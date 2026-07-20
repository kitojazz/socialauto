import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { accounts } from '../db/schema.js';
import type { Platform } from '../db/schema.js';

// ============================================================================
// Dashboard Routes
// ============================================================================
export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  // ============================================================================
  // GET /api/v1/dashboard
  // ============================================================================
  app.get('/', async (_request, reply) => {
    const allAccounts = await app.db.select().from(accounts).all();

    const dashboardData = await Promise.all(
      allAccounts.map(async (account) => {
        try {
          const data = await fetchAccountData(account);
          return {
            platform: account.platform,
            username: account.username,
            connected: true,
            ...data,
          };
        } catch (error) {
          return {
            platform: account.platform,
            username: account.username,
            connected: true,
            error: error instanceof Error ? error.message : 'Failed to fetch data',
          };
        }
      }),
    );

    return reply.send({ data: dashboardData });
  });

  // ============================================================================
  // GET /api/v1/dashboard/:platform
  // ============================================================================
  app.get<{ Params: { platform: string } }>('/:platform', async (request, reply) => {
    const { platform } = request.params;
    
    const account = await app.db
      .select()
      .from(accounts)
      .where(eq(accounts.platform, platform as Platform))
      .get();

    if (!account) {
      return reply.status(404).send({ error: `No ${platform} account connected` });
    }

    try {
      const data = await fetchAccountData(account);
      return reply.send({
        platform: account.platform,
        username: account.username,
        connected: true,
        ...data,
      });
    } catch (error) {
      return reply.status(500).send({
        error: error instanceof Error ? error.message : 'Failed to fetch data',
      });
    }
  });
}

// ============================================================================
// Helper Functions
// ============================================================================
async function fetchAccountData(_account: unknown) {
  // TODO: Implement token refresh and data fetching
  // For now, return stub data
  return {
    stats: {
      subscribers: 0,
      views: 0,
    },
  };
}
