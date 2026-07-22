import 'dotenv/config';
import { createDatabase } from './db/index.js';
import { accounts } from './db/schema.js';
import { eq } from 'drizzle-orm';

const dbPath = process.env.DB_PATH ?? './data/socialauto.db';
const { db } = createDatabase(dbPath);

async function seedAccounts() {
  console.log('🌱 Seeding accounts...');

  // YouTube account
  // Para obtener tus tokens: conecta tu cuenta YouTube desde el dashboard
  const youtubeExisting = await db
    .select()
    .from(accounts)
    .where(eq(accounts.platform, 'youtube'))
    .get();

  if (!youtubeExisting) {
    await db.insert(accounts).values({
      platform: 'youtube',
      platformUserId: 'TU_YOUTUBE_USER_ID_AQUI',
      username: 'Tu canal de YouTube',
      accessToken: 'TU_YOUTUBE_ACCESS_TOKEN_AQUI',
      refreshToken: 'TU_YOUTUBE_REFRESH_TOKEN_AQUI',
      tokenExpiresAt: new Date(0), // Force refresh on first use
    });
    console.log('✅ YouTube account created');
  } else {
    console.log('ℹ️  YouTube account already exists, skipping');
  }

  // Instagram account
  // Para obtener tus tokens: conecta tu cuenta Instagram desde el dashboard
  const igExisting = await db
    .select()
    .from(accounts)
    .where(eq(accounts.platform, 'instagram'))
    .get();

  if (!igExisting) {
    await db.insert(accounts).values({
      platform: 'instagram',
      platformUserId: 'TU_IG_USER_ID_AQUI',
      username: 'tu_usuario_instagram',
      accessToken: 'TU_INSTAGRAM_ACCESS_TOKEN_AQUI',
      refreshToken: null,
      tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // ~60 days from now
    });
    console.log('✅ Instagram account created');
  } else {
    console.log('ℹ️  Instagram account already exists, skipping');
  }

  console.log('🌱 Seed complete');
}

seedAccounts().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
