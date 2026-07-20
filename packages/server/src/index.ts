import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { config } from './config/index.js';
import { createDatabase, type DrizzleDB } from './db/index.js';
import { TokenManager } from './auth/token-manager.js';
import { YouTubeClient } from './clients/youtube.js';
import { InstagramClient } from './clients/instagram.js';
import { TikTokClient } from './clients/tiktok.js';
import { apiKeyAuth, corsOptions, rateLimitOptions } from './middleware/index.js';
import { postsRoutes } from './routes/posts.js';
import { accountsRoutes } from './routes/accounts.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { calendarRoutes } from './routes/calendar.js';
import { videoLibraryRoutes } from './routes/video-library.js';
import { oauthRoutes } from './routes/oauth.js';
import { healthRoutes } from './routes/health.js';

// ============================================================================
// Database
// ============================================================================
const { db, sqlite } = createDatabase(config.database.path);

// ============================================================================
// Services
// ============================================================================
const tokenManager = new TokenManager(db);

// ============================================================================
// Fastify Instance
// ============================================================================
const app = Fastify({
  logger: {
    level: config.server.env === 'development' ? 'debug' : 'info',
    ...(config.server.env === 'development' && {
      transport: { target: 'pino-pretty', options: { colorize: true } },
    }),
  },
  requestIdHeader: 'x-request-id',
  genReqId: () => crypto.randomUUID(),
});

// ============================================================================
// Plugins
// ============================================================================
await app.register(cors, corsOptions);
await app.register(rateLimit, rateLimitOptions);
// ============================================================================
// Decorators (Dependency Injection)
// ============================================================================
app.decorate('db', db);
app.decorate('tokenManager', tokenManager);
app.decorate('config', config);

// ============================================================================
// Global Hooks
// ============================================================================
app.addHook('onRequest', apiKeyAuth);

// ============================================================================
// Routes
// ============================================================================
await app.register(healthRoutes, { prefix: '/health' });
await app.register(postsRoutes, { prefix: '/api/v1/posts' });
await app.register(accountsRoutes, { prefix: '/api/v1/accounts' });
await app.register(dashboardRoutes, { prefix: '/api/v1/dashboard' });
await app.register(calendarRoutes, { prefix: '/api/v1/calendar' });
await app.register(videoLibraryRoutes, { prefix: '/api/v1/video_library' });
await app.register(oauthRoutes, { prefix: '/auth' });

// ============================================================================
// Start Server
// ============================================================================
async function start() {
  try {
    await app.listen({ port: config.server.port, host: config.server.host });
    app.log.info(`🚀 SocialAuto server running at http://${config.server.host}:${config.server.port}`);
    app.log.info(`📊 Environment: ${config.server.env}`);
    app.log.info(`📁 Database: ${config.database.path}`);
  } catch (err) {
    app.log.error(err, 'Failed to start server');
    process.exit(1);
  }
}

// ============================================================================
// Graceful Shutdown
// ============================================================================
const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];

for (const signal of signals) {
  process.on(signal, async () => {
    await app.close();
    
    // Close database connection gracefully
    try {
      sqlite.pragma('wal_checkpoint(TRUNCATE)');
      sqlite.close();
      app.log.info('Database connection closed');
    } catch (err) {
      app.log.error(err, 'Error closing database');
    }
    
    process.exit(0);
  });
}

// ============================================================================
// Type Augmentation
// ============================================================================
declare module 'fastify' {
  interface FastifyInstance {
    db: DrizzleDB;
    tokenManager: TokenManager;
    config: typeof config;
    youtube: typeof YouTubeClient;
    instagram: typeof InstagramClient;
    tiktok: typeof TikTokClient;
  }
}

// ============================================================================
// Run
// ============================================================================
start();
