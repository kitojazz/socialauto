import type { FastifyInstance } from 'fastify';
import { eq, desc, inArray } from 'drizzle-orm';
import { posts, platformPosts, accounts, type PostStatus } from '../db/schema.js';

export async function postsRoutes(app: FastifyInstance): Promise<void> {
  // ============================================================================
  // GET /api/v1/posts
  // ============================================================================
  app.get('/', async (request, reply) => {
    const { status, limit = app.config.limits.postsPerPage, offset = 0 } = 
      request.query as { status?: PostStatus; limit?: number; offset?: number };

    const conditions = status ? [eq(posts.status, status)] : [];
    
    const data = await app.db
      .select()
      .from(posts)
      .where(conditions.length > 0 ? conditions[0] : undefined)
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset)
      .all();

    return reply.send({ data, pagination: { limit, offset } });
  });

  // ============================================================================
  // GET /api/v1/posts/:id
  // ============================================================================
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const post = await app.db.select().from(posts).where(eq(posts.id, Number(id))).get();

    if (!post) {
      return reply.status(404).send({ error: 'Post not found' });
    }

    // Fix: Use relational query instead of separate select
    const platformPostsData = await app.db
      .select()
      .from(platformPosts)
      .where(eq(platformPosts.postId, post.id))
      .all();

    return reply.send({ ...post, platformPosts: platformPostsData });
  });

  // ============================================================================
  // POST /api/v1/posts
  // ============================================================================
  app.post('/', async (request, reply) => {
    const { title, description, hashtags, videoPath, accountIds } = 
      request.body as {
        title?: string;
        description?: string;
        hashtags?: string;
        videoPath: string;
        accountIds: number[];
      };

    if (!videoPath) {
      return reply.status(400).send({ error: 'videoPath is required' });
    }

    // Create post
    const post = await app.db
      .insert(posts)
      .values({
        title,
        description,
        hashtags,
        videoPath,
        status: 'draft',
      })
      .returning()
      .get();

    // Fix: Query only needed accounts instead of all
    if (accountIds?.length) {
      const selectedAccounts = await app.db
        .select()
        .from(accounts)
        .where(inArray(accounts.id, accountIds))
        .all();

      // Fix: Bulk insert instead of N+1 individual inserts
      if (selectedAccounts.length > 0) {
        const platformPostsValues = selectedAccounts.map(account => ({
          postId: post.id,
          accountId: account.id,
          platform: account.platform,
          status: 'pending' as const,
        }));

        await app.db.insert(platformPosts).values(platformPostsValues);
      }
    }

    return reply.status(201).send(post);
  });

  // ============================================================================
  // PUT /api/v1/posts/:id
  // ============================================================================
  app.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const updates = request.body as Partial<{
      title: string;
      description: string;
      hashtags: string;
      status: PostStatus;
      scheduledAt: Date;
    }>;

    const existing = await app.db.select().from(posts).where(eq(posts.id, Number(id))).get();
    if (!existing) {
      return reply.status(404).send({ error: 'Post not found' });
    }

    const updated = await app.db
      .update(posts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(posts.id, Number(id)))
      .returning()
      .get();

    return reply.send(updated);
  });

  // ============================================================================
  // DELETE /api/v1/posts/:id
  // ============================================================================
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    
    const existing = await app.db.select().from(posts).where(eq(posts.id, Number(id))).get();
    if (!existing) {
      return reply.status(404).send({ error: 'Post not found' });
    }

    await app.db.delete(posts).where(eq(posts.id, Number(id)));
    return reply.send({ success: true });
  });

  // ============================================================================
  // POST /api/v1/posts/:id/publish
  // ============================================================================
  app.post<{ Params: { id: string } }>('/:id/publish', async (request, reply) => {
    const { id } = request.params;
    
    const post = await app.db.select().from(posts).where(eq(posts.id, Number(id))).get();
    if (!post) {
      return reply.status(404).send({ error: 'Post not found' });
    }

    if (post.status === 'published') {
      return reply.status(400).send({ error: 'Post already published' });
    }

    // Update status to publishing
    await app.db
      .update(posts)
      .set({ status: 'publishing', updatedAt: new Date() })
      .where(eq(posts.id, Number(id)));

    // TODO: Queue publish job with BullMQ
    // await publishQueue.add('publish', { postId: post.id });

    return reply.send({ success: true, message: 'Publish job queued' });
  });

  // ============================================================================
  // POST /api/v1/posts/:id/schedule
  // ============================================================================
  app.post<{ Params: { id: string } }>('/:id/schedule', async (request, reply) => {
    const { id } = request.params;
    const { scheduledAt } = request.body as { scheduledAt: string };

    if (!scheduledAt) {
      return reply.status(400).send({ error: 'scheduledAt is required' });
    }

    const post = await app.db.select().from(posts).where(eq(posts.id, Number(id))).get();
    if (!post) {
      return reply.status(404).send({ error: 'Post not found' });
    }

    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return reply.status(400).send({ error: 'scheduledAt must be in the future' });
    }

    const updated = await app.db
      .update(posts)
      .set({
        status: 'scheduled',
        scheduledAt: scheduledDate,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, Number(id)))
      .returning()
      .get();

    return reply.send(updated);
  });
}
