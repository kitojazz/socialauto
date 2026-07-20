import pino from 'pino';

const logger = pino({ name: 'api-client' });

// ============================================================================
// Types
// ============================================================================
export interface ApiClientConfig {
  baseUrl: string;
  headers?: Record<string, string>;
  timeout?: number;
  retry?: RetryConfig;
}

export interface RetryConfig {
  attempts: number;
  backoff: 'linear' | 'exponential';
  baseDelay: number;
}

export interface RequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
  body?: unknown;
  timeout?: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
  headers: Record<string, string>;
}

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: unknown;
}

// ============================================================================
// Custom Error Classes
// ============================================================================
export class NonRetryableError extends Error {
  public status: number;
  public details: unknown;
  
  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.name = 'NonRetryableError';
    this.status = status;
    this.details = details;
  }
}

// ============================================================================
// Base API Client
// ============================================================================
export abstract class BaseApiClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private retryConfig: RetryConfig;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.defaultHeaders = config.headers ?? {};
    this.timeout = config.timeout ?? 10_000;
    this.retryConfig = config.retry ?? {
      attempts: 3,
      backoff: 'exponential',
      baseDelay: 1_000,
    };
  }

  protected async request<T>(options: RequestOptions): Promise<ApiResponse<T>> {
    const { method, path, headers = {}, query, body, timeout } = options;
    
    const url = new URL(`${this.baseUrl}${path}`);
    
    // Add query parameters
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        url.searchParams.set(key, String(value));
      }
    }

    const requestHeaders = {
      ...this.defaultHeaders,
      ...headers,
    };

    // Fix: Handle different body types properly
    let requestBody: string | undefined;
    let contentType = 'application/json';
    
    if (body) {
      if (body instanceof URLSearchParams) {
        // Form-encoded body (used by OAuth)
        requestBody = body.toString();
        contentType = 'application/x-www-form-urlencoded';
      } else if (typeof body === 'string') {
        // Raw string body
        requestBody = body;
      } else if (Buffer.isBuffer(body)) {
        // Binary body
        requestBody = body.toString();
        contentType = 'application/octet-stream';
      } else {
        // JSON body
        requestBody = JSON.stringify(body);
      }
      
      // Only set Content-Type if not already set
      if (!headers['Content-Type']) {
        requestHeaders['Content-Type'] = contentType;
      }
    }

    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.retryConfig.attempts; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout ?? this.timeout);

        const response = await fetch(url.toString(), {
          method,
          headers: requestHeaders,
          body: requestBody,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const responseHeaders: Record<string, string> = {};
        response.headers.forEach((value, key) => {
          responseHeaders[key] = value;
        });

        let data: T;
        const contentType = responseHeaders['content-type'] ?? '';
        
        if (contentType.includes('application/json')) {
          data = await response.json() as T;
        } else {
          data = (await response.text()) as unknown as T;
        }

        if (!response.ok) {
          const error: ApiError = {
            message: `HTTP ${response.status}: ${response.statusText}`,
            status: response.status,
            details: data,
          };
          
          // Fix: Don't retry on client errors (4xx) - throw outside retry loop
          if (response.status >= 400 && response.status < 500) {
            throw new NonRetryableError(
              error.message,
              response.status,
              error.details,
            );
          }
          
          throw error;
        }

        return {
          ok: true,
          status: response.status,
          data,
          headers: responseHeaders,
        };
      } catch (error) {
        // Fix: Don't retry non-retryable errors
        if (error instanceof NonRetryableError) {
          throw error;
        }
        
        lastError = error as Error;
        
        if (attempt < this.retryConfig.attempts) {
          const delay = this.calculateDelay(attempt);
          logger.warn({ attempt, delay, error: lastError.message }, 'Request failed, retrying...');
          await this.sleep(delay);
        }
      }
    }

    throw lastError;
  }

  private calculateDelay(attempt: number): number {
    const baseDelay = this.retryConfig.backoff === 'linear'
      ? this.retryConfig.baseDelay * attempt
      : this.retryConfig.baseDelay * Math.pow(2, attempt - 1);
    
    // Fix: Add jitter to prevent thundering herd
    const jitter = baseDelay * (0.5 + Math.random() * 0.5);
    return Math.round(jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Convenience methods
  protected async get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'GET', path, query });
  }

  protected async post<T>(path: string, body?: unknown, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'POST', path, body, headers });
  }

  protected async put<T>(path: string, body?: unknown, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'PUT', path, body, headers });
  }

  protected async delete<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>({ method: 'DELETE', path });
  }
}
