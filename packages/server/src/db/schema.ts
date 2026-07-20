import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// Accounts Table
// ============================================================================
export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  platform: text('platform', { enum: ['youtube', 'instagram', 'tiktok'] }).notNull(),
  platformUserId: text('platform_user_id').notNull(),
  username: text('username').notNull(),
  accessToken: text('access_token').notNull(),
  refreshToken: text('refresh_token'),
  tokenExpiresAt: integer('token_expires_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_accounts_platform').on(table.platform),
  uniqueIndex('idx_accounts_platform_user').on(table.platform, table.platformUserId),
]);

// ============================================================================
// Posts Table
// ============================================================================
export const posts = sqliteTable('posts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title'),
  description: text('description'),
  hashtags: text('hashtags'),
  videoPath: text('video_path').notNull(),
  status: text('status', { enum: ['draft', 'scheduled', 'publishing', 'published', 'failed'] }).notNull().default('draft'),
  scheduledAt: integer('scheduled_at', { mode: 'timestamp' }),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
  source: text('source').notNull().default('socialauto'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_posts_status').on(table.status),
  index('idx_posts_scheduled_at').on(table.scheduledAt),
]);

// ============================================================================
// Platform Posts Table
// ============================================================================
export const platformPosts = sqliteTable('platform_posts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  accountId: integer('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  platform: text('platform', { enum: ['youtube', 'instagram', 'tiktok'] }).notNull(),
  status: text('status', { enum: ['pending', 'uploading', 'processing', 'published', 'failed'] }).notNull().default('pending'),
  platformPostId: text('platform_post_id'),
  errorMessage: text('error_message'),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_platform_posts_post_id').on(table.postId),
  index('idx_platform_posts_account_id').on(table.accountId),
  index('idx_platform_posts_status').on(table.status),
  uniqueIndex('idx_platform_posts_post_account').on(table.postId, table.accountId),
]);

// ============================================================================
// Video Projects Table (AI Video Editor)
// ============================================================================
export const videoProjects = sqliteTable('video_projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status', { enum: ['draft', 'processing', 'completed', 'failed'] }).notNull().default('draft'),
  videoPath: text('video_path'),
  thumbnailPath: text('thumbnail_path'),
  duration: integer('duration'), // in seconds
  resolution: text('resolution'), // e.g., "1920x1080"
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_video_projects_status').on(table.status),
]);

// ============================================================================
// Video Segments Table
// ============================================================================
export const videoSegments = sqliteTable('video_segments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => videoProjects.id, { onDelete: 'cascade' }),
  order: integer('order').notNull(),
  startTime: integer('start_time').notNull(), // in milliseconds
  endTime: integer('end_time').notNull(), // in milliseconds
  textOverlay: text('text_overlay'),
  transition: text('transition'),
  sourceVideoPath: text('source_video_path').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_video_segments_project_id').on(table.projectId),
]);

// ============================================================================
// Video Subtitles Table
// ============================================================================
export const videoSubtitles = sqliteTable('video_subtitles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => videoProjects.id, { onDelete: 'cascade' }),
  text: text('text').notNull(),
  startMs: integer('start_ms').notNull(),
  endMs: integer('end_ms').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_video_subtitles_project_id').on(table.projectId),
]);

// ============================================================================
// AI Generation Jobs Table
// ============================================================================
export const aiGenerationJobs = sqliteTable('ai_generation_jobs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').references(() => videoProjects.id, { onDelete: 'set null' }),
  jobType: text('job_type', { enum: ['script', 'subtitles', 'voiceover', 'thumbnail', 'video'] }).notNull(),
  status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] }).notNull().default('pending'),
  prompt: text('prompt'),
  result: text('result'), // JSON stringified result
  errorMessage: text('error_message'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_ai_jobs_project_id').on(table.projectId),
  index('idx_ai_jobs_status').on(table.status),
]);

// ============================================================================
// Relations
// ============================================================================
export const accountsRelations = relations(accounts, ({ many }) => ({
  platformPosts: many(platformPosts),
}));

export const postsRelations = relations(posts, ({ many }) => ({
  platformPosts: many(platformPosts),
}));

export const platformPostsRelations = relations(platformPosts, ({ one }) => ({
  post: one(posts, { fields: [platformPosts.postId], references: [posts.id] }),
  account: one(accounts, { fields: [platformPosts.accountId], references: [accounts.id] }),
}));

export const videoProjectsRelations = relations(videoProjects, ({ many }) => ({
  segments: many(videoSegments),
  subtitles: many(videoSubtitles),
  jobs: many(aiGenerationJobs),
}));

export const videoSegmentsRelations = relations(videoSegments, ({ one }) => ({
  project: one(videoProjects, { fields: [videoSegments.projectId], references: [videoProjects.id] }),
}));

export const videoSubtitlesRelations = relations(videoSubtitles, ({ one }) => ({
  project: one(videoProjects, { fields: [videoSubtitles.projectId], references: [videoProjects.id] }),
}));

export const aiGenerationJobsRelations = relations(aiGenerationJobs, ({ one }) => ({
  project: one(videoProjects, { fields: [aiGenerationJobs.projectId], references: [videoProjects.id] }),
}));

// ============================================================================
// Types
// ============================================================================
export type Platform = 'youtube' | 'instagram' | 'tiktok';
export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';
export type PlatformPostStatus = 'pending' | 'uploading' | 'processing' | 'published' | 'failed';

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

export type PlatformPost = typeof platformPosts.$inferSelect;
export type NewPlatformPost = typeof platformPosts.$inferInsert;

export type VideoProject = typeof videoProjects.$inferSelect;
export type NewVideoProject = typeof videoProjects.$inferInsert;

export type VideoSegment = typeof videoSegments.$inferSelect;
export type NewVideoSegment = typeof videoSegments.$inferInsert;

export type VideoSubtitle = typeof videoSubtitles.$inferSelect;
export type NewVideoSubtitle = typeof videoSubtitles.$inferInsert;

export type AiGenerationJob = typeof aiGenerationJobs.$inferSelect;
export type NewAiGenerationJob = typeof aiGenerationJobs.$inferInsert;
