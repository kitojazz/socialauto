import type { FastifyInstance } from 'fastify';
import { and, gte, lte } from 'drizzle-orm';
import { posts, accounts } from '../db/schema.js';

// ============================================================================
// Calendar Routes
// ============================================================================
export async function calendarRoutes(app: FastifyInstance): Promise<void> {
  // ============================================================================
  // GET /api/v1/calendar
  // ============================================================================
  app.get('/', async (request, reply) => {
    const { start, end } = request.query as { start?: string; end?: string };

    // Build query conditions
    const conditions = [];
    
    if (start) {
      conditions.push(gte(posts.scheduledAt, new Date(start)));
    }
    
    if (end) {
      conditions.push(lte(posts.scheduledAt, new Date(end)));
    }

    // Fetch posts
    const postsData = await app.db
      .select()
      .from(posts)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .all();

    // Transform to calendar events
    const events = postsData.map(post => ({
      id: post.id,
      title: post.title ?? 'Untitled Post',
      start: post.scheduledAt ?? post.createdAt,
      end: post.scheduledAt ?? post.createdAt,
      status: post.status,
      videoPath: post.videoPath,
      color: post.status === 'published' ? '#22c55e' : 
             post.status === 'scheduled' ? '#3b82f6' : 
             post.status === 'failed' ? '#ef4444' : '#6b7280',
      textColor: '#ffffff',
    }));

    // Fetch platform-specific events if accounts are connected
    const connectedAccounts = await app.db.select().from(accounts).all();
    
    for (const account of connectedAccounts) {
      try {
        const platformEvents = await fetchPlatformEvents(account);
        events.push(...platformEvents);
      } catch (error) {
        // Log error but don't fail the entire request
        app.log.error({ platform: account.platform, error }, 'Failed to fetch platform events');
      }
    }

    return reply.send({ data: events });
  });
}

// ============================================================================
// Helper Functions
// ============================================================================
async function fetchPlatformEvents(_account: unknown) {
  const events: Array<{
    id: number;
    title: string;
    start: Date;
    end: Date;
    status: 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';
    videoPath: string;
    color: string;
    textColor: string;
  }> = [];

  // TODO: Implement platform-specific calendar fetching
  // This would call YouTube/Instagram/TikTok APIs to get scheduled content
  
  return events;
}
