import type { Platform } from '../db/schema.js';

// ============================================================================
// Platform Configuration Types
// ============================================================================
export interface PlatformConfig {
  readonly name: string;
  readonly color: string;
  readonly icon: string;
  readonly authUrl: string;
  readonly tokenUrl: string;
  readonly apiBaseUrl: string;
  readonly scopes: readonly string[];
  readonly tokenLifetimeDays: number;
}

// ============================================================================
// Platform Registry
// ============================================================================
export const PlatformRegistry = {
  youtube: {
    name: 'YouTube',
    color: '#ef4444',
    icon: 'youtube',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    apiBaseUrl: 'https://www.googleapis.com/youtube/v3',
    scopes: ['https://www.googleapis.com/auth/youtube.upload'],
    tokenLifetimeDays: 60,
  },
  instagram: {
    name: 'Instagram',
    color: '#e1306c',
    icon: 'instagram',
    authUrl: 'https://www.facebook.com/v25.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v25.0/oauth/access_token',
    apiBaseUrl: 'https://graph.facebook.com/v25.0',
    scopes: [
      'instagram_business_basic',
      'instagram_business_content_publish',
      'pages_show_list',
      'pages_read_engagement',
    ],
    tokenLifetimeDays: 60,
  },
  tiktok: {
    name: 'TikTok',
    color: '#000000',
    icon: 'tiktok',
    authUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    apiBaseUrl: 'https://open.tiktokapis.com/v2',
    scopes: ['video.upload', 'video.publish'],
    tokenLifetimeDays: 60,
  },
} as const satisfies Record<Platform, PlatformConfig>;

// ============================================================================
// Helper Functions
// ============================================================================
export function getPlatformConfig(platform: Platform): PlatformConfig {
  const config = PlatformRegistry[platform];
  if (!config) {
    throw new Error(`Unknown platform: ${platform}`);
  }
  return config;
}

export function isPlatform(value: string): value is Platform {
  return value in PlatformRegistry;
}

export function getSupportedPlatforms(): Platform[] {
  return Object.keys(PlatformRegistry) as Platform[];
}

export function getPlatformColor(platform: Platform): string {
  return getPlatformConfig(platform).color;
}

export function getPlatformIcon(platform: Platform): string {
  return getPlatformConfig(platform).icon;
}
