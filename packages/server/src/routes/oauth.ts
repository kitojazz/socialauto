import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { accounts } from '../db/schema.js';
import { BaseApiClient } from '../clients/base.js';
import { YouTubeClient } from '../clients/youtube.js';
import { validateOAuthState } from '../auth/oauth-state.js';

// ============================================================================
// OAuth API Clients
// ============================================================================
class InstagramOAuthClient extends BaseApiClient {
  constructor() {
    super({
      baseUrl: 'https://graph.facebook.com/v25.0',
    });
  }

  async exchangeCode(code: string, redirectUri: string) {
    return this.post<{ access_token: string; expires_in: number }>('/oauth/access_token', {
      client_id: process.env.INSTAGRAM_CLIENT_ID,
      client_secret: process.env.INSTAGRAM_CLIENT_SECRET,
      redirect_uri: redirectUri,
      code,
    });
  }

  async exchangeForLongLived(shortLivedToken: string) {
    return this.post<{ access_token: string; expires_in: number }>('/oauth/access_token', {
      grant_type: 'fb_exchange_token',
      client_id: process.env.INSTAGRAM_CLIENT_ID,
      client_secret: process.env.INSTAGRAM_CLIENT_SECRET,
      fb_exchange_token: shortLivedToken,
    });
  }

  async getPages(accessToken: string) {
    return this.get<{ data: Array<{ id: string; name: string; access_token: string; instagram_business_account?: { id: string } }> }>(
      '/me/accounts',
      { fields: 'id,name,access_token,instagram_business_account', access_token: accessToken },
    );
  }

  async getInstagramUsername(igAccountId: string, pageAccessToken: string) {
    return this.get<{ username: string }>(
      `/${igAccountId}`,
      { fields: 'username', access_token: pageAccessToken },
    );
  }
}

class TiktokOAuthClient extends BaseApiClient {
  constructor() {
    super({
      baseUrl: 'https://open.tiktokapis.com/v2',
    });
  }

  async exchangeCode(code: string, redirectUri: string) {
    return this.post<{ access_token: string; refresh_token: string; expires_in: number; open_id: string }>(
      '/oauth/token/',
      new URLSearchParams({
        client_key: process.env.TIKTOK_CLIENT_KEY ?? '',
        client_secret: process.env.TIKTOK_CLIENT_SECRET ?? '',
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
      { 'Content-Type': 'application/x-www-form-urlencoded' },
    );
  }

  async getUserInfo(accessToken: string) {
    return this.get<{ data: { user: { display_name: string; open_id: string } } }>(
      '/user/info/',
      { access_token: accessToken },
    );
  }
}

class YoutubeOAuthClient extends BaseApiClient {
  constructor() {
    super({
      baseUrl: 'https://oauth2.googleapis.com',
    });
  }

  async exchangeCode(code: string, redirectUri: string) {
    return this.post<{ access_token: string; refresh_token: string; expires_in: number }>(
      '/token',
      new URLSearchParams({
        client_id: process.env.YOUTUBE_CLIENT_ID ?? '',
        client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '',
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
      { 'Content-Type': 'application/x-www-form-urlencoded' },
    );
  }
}

// ============================================================================
// OAuth Routes
// ============================================================================
export async function oauthRoutes(app: FastifyInstance): Promise<void> {
  const frontendUrl = app.config.frontend.url;

  // ============================================================================
  // GET /auth/instagram/callback
  // ============================================================================
  app.get('/instagram/callback', async (request, reply) => {
    const { code, state } = request.query as { code?: string; state?: string };

    if (!code) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=No authorization code received`);
    }

    // Fix: Validate CSRF state parameter
    if (!state || !validateOAuthState(state)) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Invalid OAuth state`);
    }

    const baseUrl = process.env.NGROK_URL ?? `${request.protocol}://${request.hostname}`;
    const redirectUri = `${baseUrl}/auth/instagram/callback`;

    try {
      const client = new InstagramOAuthClient();

      // Exchange code for short-lived token
      const tokenResponse = await client.exchangeCode(code, redirectUri);
      if (!tokenResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Token exchange failed`);
      }

      // Exchange for long-lived token
      const longLivedResponse = await client.exchangeForLongLived(tokenResponse.data.access_token);
      if (!longLivedResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Long-lived token exchange failed`);
      }

      // Get pages and find Instagram account
      const pagesResponse = await client.getPages(longLivedResponse.data.access_token);
      if (!pagesResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Failed to get pages`);
      }

      const page = pagesResponse.data.data.find(p => p.instagram_business_account);
      if (!page) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=No Instagram Business Account found`);
      }

      // Get Instagram username
      const usernameResponse = await client.getInstagramUsername(
        page.instagram_business_account!.id,
        page.access_token,
      );

      // Save or update account
      const platformUserId = page.instagram_business_account!.id;
      const existingAccount = await app.db
        .select()
        .from(accounts)
        .where(eq(accounts.platformUserId, platformUserId))
        .get();

      if (existingAccount) {
        await app.db
          .update(accounts)
          .set({
            accessToken: longLivedResponse.data.access_token,
            refreshToken: page.access_token,
            tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
            updatedAt: new Date(),
          })
          .where(eq(accounts.id, existingAccount.id));
      } else {
        await app.db.insert(accounts).values({
          platform: 'instagram',
          platformUserId,
          username: usernameResponse.ok ? usernameResponse.data.username : 'unknown',
          accessToken: longLivedResponse.data.access_token,
          refreshToken: page.access_token,
          tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        });
      }

      return reply.redirect(`${frontendUrl}/accounts?oauth_success=instagram`);
    } catch (error) {
      app.log.error(error, 'Instagram OAuth error');
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Internal error during authentication`);
    }
  });

  // ============================================================================
  // GET /auth/tiktok/callback
  // ============================================================================
  app.get('/tiktok/callback', async (request, reply) => {
    const { code, state } = request.query as { code?: string; state?: string };

    if (!code) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=No authorization code received`);
    }

    // Fix: Validate CSRF state parameter
    if (!state || !validateOAuthState(state)) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Invalid OAuth state`);
    }

    const baseUrl = process.env.NGROK_URL ?? `${request.protocol}://${request.hostname}`;
    const redirectUri = `${baseUrl}/auth/tiktok/callback`;

    try {
      const client = new TiktokOAuthClient();

      // Exchange code for tokens
      const tokenResponse = await client.exchangeCode(code, redirectUri);
      if (!tokenResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Token exchange failed`);
      }

      // Get user info
      const userResponse = await client.getUserInfo(tokenResponse.data.access_token);
      if (!userResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Failed to get user info`);
      }

      const { open_id, display_name } = userResponse.data.data.user;

      // Save or update account
      const existingAccount = await app.db
        .select()
        .from(accounts)
        .where(eq(accounts.platformUserId, open_id))
        .get();

      if (existingAccount) {
        await app.db
          .update(accounts)
          .set({
            accessToken: tokenResponse.data.access_token,
            refreshToken: tokenResponse.data.refresh_token,
            tokenExpiresAt: new Date(Date.now() + tokenResponse.data.expires_in * 1000),
            updatedAt: new Date(),
          })
          .where(eq(accounts.id, existingAccount.id));
      } else {
        await app.db.insert(accounts).values({
          platform: 'tiktok',
          platformUserId: open_id,
          username: display_name,
          accessToken: tokenResponse.data.access_token,
          refreshToken: tokenResponse.data.refresh_token,
          tokenExpiresAt: new Date(Date.now() + tokenResponse.data.expires_in * 1000),
        });
      }

      return reply.redirect(`${frontendUrl}/accounts?oauth_success=tiktok`);
    } catch (error) {
      app.log.error(error, 'TikTok OAuth error');
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Internal error during authentication`);
    }
  });

  // ============================================================================
  // GET /auth/youtube/callback
  // ============================================================================
  app.get('/youtube/callback', async (request, reply) => {
    const { code, state } = request.query as { code?: string; state?: string };

    if (!code) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=No authorization code received`);
    }

    // Fix: Validate CSRF state parameter
    if (!state || !validateOAuthState(state)) {
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Invalid OAuth state`);
    }

    const baseUrl = process.env.NGROK_URL ?? `${request.protocol}://${request.hostname}`;
    const redirectUri = `${baseUrl}/auth/youtube/callback`;

    try {
      const client = new YoutubeOAuthClient();

      // Exchange code for tokens
      const tokenResponse = await client.exchangeCode(code, redirectUri);
      if (!tokenResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Token exchange failed`);
      }

      // Get channel info from YouTube API (uses youtube.upload scope, no extra scope needed)
      const ytClient = new YouTubeClient(tokenResponse.data.access_token);
      const channelResponse = await ytClient.getChannelInfo();

      if (!channelResponse.ok) {
        return reply.redirect(`${frontendUrl}/accounts?oauth_error=Failed to get channel info`);
      }

      const userInfo = {
        id: channelResponse.data.id,
        name: channelResponse.data.title,
      };

      // Save or update account
      const existingAccount = await app.db
        .select()
        .from(accounts)
        .where(eq(accounts.platformUserId, userInfo.id))
        .get();

      if (existingAccount) {
        await app.db
          .update(accounts)
          .set({
            accessToken: tokenResponse.data.access_token,
            refreshToken: tokenResponse.data.refresh_token,
            tokenExpiresAt: new Date(Date.now() + tokenResponse.data.expires_in * 1000),
            updatedAt: new Date(),
          })
          .where(eq(accounts.id, existingAccount.id));
      } else {
        await app.db.insert(accounts).values({
          platform: 'youtube',
          platformUserId: userInfo.id,
          username: userInfo.name,
          accessToken: tokenResponse.data.access_token,
          refreshToken: tokenResponse.data.refresh_token,
          tokenExpiresAt: new Date(Date.now() + tokenResponse.data.expires_in * 1000),
        });
      }

      return reply.redirect(`${frontendUrl}/accounts?oauth_success=youtube`);
    } catch (error) {
      app.log.error(error, 'YouTube OAuth error');
      return reply.redirect(`${frontendUrl}/accounts?oauth_error=Internal error during authentication`);
    }
  });
}
