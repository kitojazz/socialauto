import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { accounts, type Account } from '../db/schema.js';
import type { Platform } from '../db/schema.js';
import { YouTubeClient } from '../clients/youtube.js';
import { InstagramClient } from '../clients/instagram.js';
import { TokenManager } from '../auth/token-manager.js';

// ============================================================================
// Dashboard Routes
// ============================================================================
export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  const tokenManager = new TokenManager(app.db);

  // ============================================================================
  // GET /api/v1/dashboard
  // ============================================================================
  app.get('/', async (_request, reply) => {
    const allAccounts = await app.db.select().from(accounts).all();

    const accountResults = await Promise.all(
      allAccounts.map(async (account) => {
        try {
          const data = await fetchAccountData(account, tokenManager);
          return { platform: account.platform, username: account.username, connected: true, ...data };
        } catch (error) {
          return { platform: account.platform, username: account.username, connected: true, error: error instanceof Error ? error.message : 'Failed to fetch data' };
        }
      }),
    );

    const connectedAccounts = accountResults.filter(a => a.connected && !a.error) as Array<typeof accountResults[number] & { stats: Record<string, number> }>;
    const summary = {
      total_accounts: connectedAccounts.length,
      total_views: connectedAccounts.reduce((sum, a) => sum + (a.stats.total_views || 0), 0),
      total_followers: connectedAccounts.reduce((sum, a) => sum + (a.stats.followers || a.stats.subscribers || 0), 0),
      total_videos: connectedAccounts.reduce((sum, a) => sum + (a.stats.total_videos || a.stats.posts || 0), 0),
    };

    return reply.send({ accounts: accountResults, summary });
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
      const data = await fetchAccountData(account, tokenManager);
      return reply.send({ platform: account.platform, username: account.username, connected: true, ...data });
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
async function fetchAccountData(account: Account, tokenManager: TokenManager) {
  const validToken = await tokenManager.getValidToken(account);

  switch (account.platform) {
    case 'youtube': {
      const client = new YouTubeClient(validToken);
      const [channelRes, videosRes] = await Promise.all([
        client.getChannelInfo(),
        client.listRecentVideos(20).catch(() => null),
      ]);

      if (!channelRes.ok) throw new Error('Failed to fetch YouTube channel info');

      const videos = videosRes?.ok ? videosRes.data : [];

      return {
        stats: {
          subscribers: channelRes.data.subscriberCount,
          total_views: channelRes.data.viewCount,
          total_videos: channelRes.data.videoCount,
        },
        channel: {
          id: channelRes.data.id,
          title: channelRes.data.title,
          thumbnail: channelRes.data.thumbnailUrl,
        },
        videos: videos.map(v => ({
          id: v.id,
          title: v.title,
          views: v.views,
          likes: v.likes,
          comments: v.comments,
          thumbnail: v.thumbnail,
          published_at: v.publishedAt,
          duration: v.duration,
        })),
      };
    }

    case 'instagram': {
      // Instagram Graph API requires the page access token (stored as refreshToken)
      const pageToken = account.refreshToken ?? validToken;
      const client = new InstagramClient(pageToken);
      const [infoRes, mediaRes] = await Promise.all([
        client.getChannelInfo(account.platformUserId),
        client.listRecentMedia(account.platformUserId, 20).catch(() => null),
      ]);

      if (!infoRes.ok) throw new Error('Failed to fetch Instagram account info');

      const media = mediaRes?.ok ? mediaRes.data : [];

      return {
        stats: {
          followers: infoRes.data.followersCount,
          total_views: 0,
          total_videos: infoRes.data.mediaCount,
          posts: infoRes.data.mediaCount,
        },
        channel: {
          id: infoRes.data.id,
          username: infoRes.data.username,
          name: infoRes.data.name,
          thumbnail: infoRes.data.profilePictureUrl,
        },
        videos: media.map(m => ({
          id: m.id,
          title: m.caption ? m.caption.slice(0, 80) : m.mediaType,
          views: 0,
          likes: m.likes,
          comments: m.comments,
          thumbnail: m.thumbnailUrl,
          published_at: m.timestamp,
          duration: '',
          platform: 'instagram',
          permalink: m.permalink,
        })),
      };
    }

    case 'tiktok': {
      return {
        stats: { followers: 0, total_views: 0, total_videos: 0 },
        videos: [],
      };
    }

    default:
      return { stats: { total_views: 0 }, videos: [] };
  }
}
