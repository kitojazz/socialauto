import type { FastifyRequest, FastifyReply } from 'fastify';
import { timingSafeEqual } from 'crypto';
import { resolve, sep } from 'path';
import { config } from '../config/index.js';

// ============================================================================
// API Key Authentication Middleware
// ============================================================================
export async function apiKeyAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  // Skip authentication for health check and auth callbacks
  const skipPaths = ['/health', '/auth'];
  if (skipPaths.some(path => request.url.startsWith(path))) {
    return;
  }

  const apiKey = request.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Missing API key',
    });
  }

  // Timing-safe comparison to prevent brute force attacks
  const apiKeyBuffer = Buffer.from(apiKey);
  const expectedBuffer = Buffer.from(config.security.apiKey);
  
  if (apiKeyBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(apiKeyBuffer, expectedBuffer)) {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Invalid API key',
    });
  }
}

// ============================================================================
// Path Guard Middleware (Prevents Path Traversal)
// ============================================================================
export function createPathGuard(allowedBasePaths: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const query = request.query as { path?: string };
    const requestedPath = query.path;
    
    if (!requestedPath) {
      return;
    }

    const resolvedPath = resolve(requestedPath);
    
    const isAllowed = allowedBasePaths.some(allowedPath => {
      const resolvedAllowed = resolve(allowedPath);
      // Fix: trailing separator check prevents sibling directory attacks
      return resolvedPath.startsWith(resolvedAllowed + sep) || 
             resolvedPath === resolvedAllowed;
    });

    if (!isAllowed) {
      return reply.status(403).send({
        error: 'Access Denied',
        message: 'Path not in allowed directories',
      });
    }
  };
}

// ============================================================================
// CORS Configuration
// ============================================================================
export const corsOptions = {
  origin: config.frontend.url,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  credentials: true,
  maxAge: 86400, // 24 hours
};

// ============================================================================
// Rate Limit Configuration
// ============================================================================
export const rateLimitOptions = {
  max: 100,
  timeWindow: '15 minutes',
  keyGenerator: (request: FastifyRequest) => {
    return (request.headers['x-api-key'] as string) ?? request.ip;
  },
  errorResponseBuilder: (_request: FastifyRequest, context: { ttl: number }) => ({
    error: 'Too Many Requests',
    message: `Rate limit exceeded, retry after ${context.ttl} seconds`,
  }),
};
