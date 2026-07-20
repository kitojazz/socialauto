import { eq, and, lt, isNotNull } from 'drizzle-orm';
import type { DrizzleDB } from '../db/index.js';
import { accounts, type Account } from '../db/schema.js';
import { getPlatformConfig } from '../platforms/registry.js';

// ============================================================================
// Types
// ============================================================================
export interface TokenRefreshResult {
  success: boolean;
  data?: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: Date;
  };
  error?: string;
}

export interface TokenManagerConfig {
  expiryBufferHours?: number;
  fetchTimeoutMs?: number;
}

// ============================================================================
// Token Manager
// ============================================================================
export class TokenManager {
  private expiryBufferMs: number;
  private fetchTimeoutMs: number;

  constructor(
    private db: DrizzleDB,
    config?: TokenManagerConfig,
  ) {
    this.expiryBufferMs = (config?.expiryBufferHours ?? 6) * 60 * 60 * 1000;
    this.fetchTimeoutMs = config?.fetchTimeoutMs ?? 30_000; // 30 second timeout
  }

  async getValidToken(account: Account): Promise<string> {
    if (this.isExpired(account)) {
      const result = await this.refresh(account);
      
      // Fix: Use the token from refresh result instead of re-querying
      if (result.success && result.data) {
        return result.data.accessToken;
      }
      
      // Fallback: re-fetch if refresh succeeded but didn't return token
      const updated = await this.db
        .select()
        .from(accounts)
        .where(eq(accounts.id, account.id))
        .get();
      
      if (!updated) {
        throw new Error(`Account ${account.id} not found after refresh`);
      }
      
      return updated.accessToken;
    }

    return account.accessToken;
  }

  async refresh(account: Account): Promise<TokenRefreshResult> {
    const config = getPlatformConfig(account.platform);

    if (!account.refreshToken) {
      return {
        success: false,
        error: `No refresh token for ${config.name} account`,
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.fetchTimeoutMs);

      const response = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: process.env[`${account.platform.toUpperCase()}_CLIENT_ID`] ?? '',
          client_secret: process.env[`${account.platform.toUpperCase()}_CLIENT_SECRET`] ?? '',
          refresh_token: account.refreshToken,
          grant_type: 'refresh_token',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: `Token refresh failed: ${JSON.stringify(error)}`,
        };
      }

      const data = await response.json() as {
        access_token: string;
        refresh_token?: string;
        expires_in: number;
      };

      const expiresAt = new Date(Date.now() + data.expires_in * 1000);

      // Update account in database
      await this.db
        .update(accounts)
        .set({
          accessToken: data.access_token,
          refreshToken: data.refresh_token ?? account.refreshToken,
          tokenExpiresAt: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(accounts.id, account.id));

      return {
        success: true,
        data: {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          expiresAt,
        },
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: `Token refresh timeout after ${this.fetchTimeoutMs}ms`,
        };
      }
      
      return {
        success: false,
        error: `Token refresh error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  async refreshAllExpiring(): Promise<{ account: Account; result: TokenRefreshResult }[]> {
    // Fix: Add filter for accounts that have refresh tokens
    const expiringAccounts = await this.db
      .select()
      .from(accounts)
      .where(
        and(
          lt(accounts.tokenExpiresAt, new Date(Date.now() + this.expiryBufferMs)),
          isNotNull(accounts.refreshToken),
        ),
      )
      .all();

    const results: { account: Account; result: TokenRefreshResult }[] = [];

    for (const account of expiringAccounts) {
      const result = await this.refresh(account);
      results.push({ account, result });
    }

    return results;
  }

  private isExpired(account: Account): boolean {
    if (!account.tokenExpiresAt) {
      return false;
    }
    return account.tokenExpiresAt.getTime() < Date.now() + this.expiryBufferMs;
  }
}
