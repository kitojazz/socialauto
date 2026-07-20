import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
dotenvConfig({ path: resolve(process.cwd(), '.env') });

// ============================================================================
// Config Schema
// ============================================================================
export interface Config {
  readonly server: {
    readonly port: number;
    readonly host: string;
    readonly env: 'development' | 'production' | 'test';
  };
  readonly database: {
    readonly path: string;
  };
  readonly oauth: {
    readonly youtube: {
      readonly clientId: string;
      readonly clientSecret: string;
    };
    readonly instagram: {
      readonly clientId: string;
      readonly clientSecret: string;
    };
    readonly tiktok: {
      readonly clientKey: string;
      readonly clientSecret: string;
    };
  };
  readonly frontend: {
    readonly url: string;
  };
  readonly security: {
    readonly apiKey: string;
    readonly allowedVideoPaths: string[];
  };
  readonly limits: {
    readonly postsPerPage: number;
    readonly dashboardItems: number;
    readonly maxUploadSize: number;
  };
}

// ============================================================================
// Config Validation
// ============================================================================
function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Invalid integer for environment variable ${key}: ${value}`);
  }
  return parsed;
}

// Fix: API key validation with production check
function getApiKey(): string {
  const value = process.env.LOCAL_API_KEY;
  const env = (process.env.NODE_ENV as Config['server']['env']) ?? 'development';
  
  if (!value) {
    if (env === 'production') {
      throw new Error('LOCAL_API_KEY is required in production');
    }
    return 'dev-key-change-in-production';
  }
  
  if (value === 'dev-key-change-in-production' && env === 'production') {
    throw new Error('LOCAL_API_KEY must be changed from default in production');
  }
  
  return value;
}

// ============================================================================
// Config Export
// ============================================================================
export const config: Config = {
  server: {
    port: getEnvInt('PORT', 3026),
    host: getEnv('HOST', '0.0.0.0'),
    env: (process.env.NODE_ENV as Config['server']['env']) ?? 'development',
  },
  database: {
    // Fix: Resolve to absolute path
    path: resolve(process.cwd(), getEnv('DB_PATH', './data/socialauto.db')),
  },
  oauth: {
    youtube: {
      clientId: getEnv('YOUTUBE_CLIENT_ID', ''),
      clientSecret: getEnv('YOUTUBE_CLIENT_SECRET', ''),
    },
    instagram: {
      clientId: getEnv('INSTAGRAM_CLIENT_ID', ''),
      clientSecret: getEnv('INSTAGRAM_CLIENT_SECRET', ''),
    },
    tiktok: {
      clientKey: getEnv('TIKTOK_CLIENT_KEY', ''),
      clientSecret: getEnv('TIKTOK_CLIENT_SECRET', ''),
    },
  },
  frontend: {
    url: getEnv('FRONTEND_URL', 'http://localhost:5173'),
  },
  security: {
    apiKey: getApiKey(),
    allowedVideoPaths: getEnv('ALLOWED_VIDEO_PATHS', '')
      .split(',')
      .filter(Boolean),
  },
  limits: {
    postsPerPage: getEnvInt('POSTS_PER_PAGE', 50),
    dashboardItems: getEnvInt('DASHBOARD_ITEMS', 10),
    maxUploadSize: getEnvInt('MAX_UPLOAD_SIZE', 100 * 1024 * 1024), // 100MB
  },
} as const;
