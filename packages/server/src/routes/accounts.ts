import type { FastifyInstance } from 'fastify';
import { eq, desc } from 'drizzle-orm';
import { accounts } from '../db/schema.js';
import { getSupportedPlatforms, getPlatformConfig } from '../platforms/registry.js';
import { generateOAuthState } from '../auth/oauth-state.js';

export async function accountsRoutes(app: FastifyInstance): Promise<void> {
  // ============================================================================
  // GET /api/v1/accounts
  // ============================================================================
  app.get('/', async (_request, reply) => {
    const data = await app.db
      .select()
      .from(accounts)
      .orderBy(desc(accounts.createdAt))
      .all();

    return reply.send({ data });
  });

  // ============================================================================
  // GET /api/v1/accounts/platforms
  // ============================================================================
  app.get('/platforms', async (_request, reply) => {
    const platforms = getSupportedPlatforms();
    
    // Fix: Single query instead of N+1
    const allAccounts = await app.db.select().from(accounts).all();
    const accountsByPlatform = new Map(allAccounts.map(a => [a.platform, a]));
    
    const data = platforms.map(platform => {
      const config = getPlatformConfig(platform);
      const account = accountsByPlatform.get(platform);

      return {
        platform,
        name: config.name,
        color: config.color,
        icon: config.icon,
        connected: !!account,
        username: account?.username,
        accountId: account?.id,
      };
    });

    return reply.send({ data });
  });

  // ============================================================================
  // DELETE /api/v1/accounts/:id
  // ============================================================================
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    
    const existing = await app.db
      .select()
      .from(accounts)
      .where(eq(accounts.id, Number(id)))
      .get();

    if (!existing) {
      return reply.status(404).send({ error: 'Account not found' });
    }

    await app.db.delete(accounts).where(eq(accounts.id, Number(id)));
    return reply.send({ success: true });
  });

  // ============================================================================
  // GET /api/v1/accounts/auth/:platform
  // ============================================================================
  app.get<{ Params: { platform: string } }>('/auth/:platform', async (request, reply) => {
    const { platform } = request.params;
    
    const supportedPlatforms = getSupportedPlatforms();
    if (!supportedPlatforms.includes(platform as any)) {
      return reply.status(400).send({ error: `Unsupported platform: ${platform}` });
    }

    const config = getPlatformConfig(platform as any);
    const baseUrl = process.env.NGROK_URL ?? `${request.protocol}://${request.hostname}`;
    const redirectUri = `${baseUrl}/auth/${platform}/callback`;
    
    // Fix: Generate CSRF state parameter
    const state = generateOAuthState();

    const params = new URLSearchParams({
      client_id: process.env[`${platform.toUpperCase()}_CLIENT_ID`] ?? '',
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: config.scopes.join(' '),
      state,
    });

    const authUrl = `${config.authUrl}?${params.toString()}`;
    return reply.send({ authUrl, redirectUri, state });
  });
}
