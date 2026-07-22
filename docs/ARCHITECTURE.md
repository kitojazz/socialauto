# Architecture — SocialAuto

## High-Level Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (React)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │Dashboard │  │Accounts  │  │Calendar  │  │Settings │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬────┘ │
│       └──────────────┴──────────────┴──────────────┘     │
│                         │ api.js                         │
└─────────────────────────┼───────────────────────────────┘
                          │ fetch()
                          │
┌─────────────────────────┼───────────────────────────────┐
│                    Vite Proxy                            │
│          /api/* → localhost:3026 (injects API key)       │
│          /auth/* → localhost:3026 (no API key)           │
└─────────────────────────┼───────────────────────────────┘
                          │
┌─────────────────────────┼───────────────────────────────┐
│                 Fastify Server (:3026)                    │
│  ┌──────────────────────┴─────────────────────────────┐ │
│  │              Middleware Pipeline                     │ │
│  │  CORS → Rate Limit → API Key Auth → Route Handler   │ │
│  └──────────────────────┬─────────────────────────────┘ │
│                         │                                │
│  ┌──────────────────────┴─────────────────────────────┐ │
│  │                   Routes                            │ │
│  │  /health  /api/v1/posts  /api/v1/accounts           │ │
│  │  /api/v1/dashboard  /api/v1/calendar                │ │
│  │  /api/v1/video_library  /auth/*                     │ │
│  └──────┬───────────┬───────────────┬────────────────┘ │
│         │           │               │                    │
│  ┌──────┴──┐  ┌─────┴─────┐  ┌─────┴──────┐           │
│  │ SQLite  │  │  Clients  │  │   OAuth    │           │
│  │(Drizzle)│  │  YouTube  │  │  YouTube   │           │
│  │         │  │  Instagram│  │  Instagram │           │
│  │         │  │  TikTok   │  │  TikTok    │           │
│  └─────────┘  └───────────┘  └────────────┘           │
│                          │                              │
└──────────────────────────┼──────────────────────────────┘
                           │ HTTPS
                           ▼
              ┌────────────────────────┐
              │   Platform APIs        │
              │  youtube.googleapis.com│
              │  graph.facebook.com    │
              │  open.tiktokapis.com   │
              └────────────────────────┘
```

## Monorepo Structure

```
socialauto/
├── package.json              # Root: workspaces, scripts
├── packages/
│   ├── server/               # Backend (Fastify + TypeScript)
│   │   ├── src/              # Source code
│   │   ├── data/             # SQLite database (gitignored)
│   │   ├── .env              # Secrets (gitignored)
│   │   ├── .env.example      # Template
│   │   ├── tsconfig.json     # TypeScript config
│   │   └── package.json      # Server dependencies
│   └── client/               # Frontend (React + Vite)
│       ├── src/              # Source code
│       ├── dist/             # Build output (gitignored)
│       ├── vite.config.js    # Vite config + proxy
│       └── package.json      # Client dependencies
├── AGENTS.md                 # AI agent configuration
├── README.md                 # User-facing docs
├── ROADMAP.md                # Pending objectives
└── docs/                     # Technical documentation
    ├── ARCHITECTURE.md       # This file
    ├── PATTERNS.md           # Design patterns
    └── STYLE.md              # Coding style
```

## Data Flow

### 1. Dashboard Load

```
Browser → GET /api/v1/dashboard
       → Fastify middleware (API key check)
       → dashboard.ts handler
       → For each account:
           → tokenManager.getValidToken(account)  // auto-refresh if expired
           → YouTubeClient.getChannelInfo()       // or InstagramClient
           → YouTubeClient.listRecentVideos(20)
       → Aggregate into {accounts, summary}
       → Return JSON
```

### 2. OAuth Flow (YouTube example)

```
Browser → GET /api/v1/accounts/auth/youtube
       → accounts.ts builds auth URL with:
           client_id, redirect_uri, scope, state (CSRF)
       → Returns {authUrl}

Browser → Opens authUrl in new tab
       → Google consent screen
       → Redirects to /auth/youtube/callback?code=xxx&state=yyy

Server → oauth.ts receives callback
       → Validates state (CSRF check)
       → Exchanges code for tokens (access + refresh)
       → Gets channel info via YouTubeClient
       → Saves to SQLite (accounts table)
       → Redirects to /accounts?oauth_success=youtube

Browser → AccountsPage detects query param
       → Shows success toast
       → Reloads accounts list
```

### 3. Token Refresh (automatic)

```
Any API call → tokenManager.getValidToken(account)
            → Checks if token expires within 6 hours
            → If expired:
                → POST to platform token URL with refresh_token
                → Updates account in database
                → Returns new access token
            → If valid:
                → Returns existing token
```

## Database Schema

### Core Tables

| Table | Purpose |
|-------|---------|
| `accounts` | Connected platform accounts (YouTube, Instagram, TikTok) |
| `posts` | Content to publish (video + metadata) |
| `platform_posts` | Per-platform publish status (many-to-one with posts) |
| `video_projects` | AI video editor projects |
| `video_segments` | Video clips within a project |
| `video_subtitles` | Subtitle tracks |
| `ai_generation_jobs` | AI task queue (script, voiceover, thumbnail, etc.) |

### Key Relationships

```
accounts ──1:N── platform_posts ──N:1── posts
video_projects ──1:N── video_segments
video_projects ──1:N── video_subtitles
video_projects ──1:N── ai_generation_jobs
```

## API Design

### Base URL

```
http://localhost:3026/api/v1
```

### Authentication

All endpoints (except `/health` and `/auth/*`) require:
```
x-api-key: dev-key-change-in-production
```

### Response Format

Success:
```json
{ "data": [...], "pagination": { "limit": 50, "offset": 0 } }
```

Error:
```json
{ "error": "Post not found" }
```

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Server health check |
| GET | `/api/v1/dashboard` | All accounts + summary stats |
| GET | `/api/v1/dashboard/:platform` | Single platform stats |
| GET | `/api/v1/accounts` | List all accounts |
| GET | `/api/v1/accounts/platforms` | Platform list with connection status |
| GET | `/api/v1/accounts/auth/:platform` | Generate OAuth URL |
| DELETE | `/api/v1/accounts/:id` | Disconnect account |
| GET | `/api/v1/posts` | List posts (filter by status) |
| POST | `/api/v1/posts` | Create post |
| GET | `/api/v1/posts/:id` | Get post with platform status |
| PUT | `/api/v1/posts/:id` | Update post |
| DELETE | `/api/v1/posts/:id` | Delete post |
| POST | `/api/v1/posts/:id/publish` | Queue publish job |
| POST | `/api/v1/posts/:id/schedule` | Schedule for later |
| GET | `/api/v1/calendar` | Scheduled posts for date range |
| GET | `/api/v1/video_library/browse` | Browse local video folders |
| GET | `/api/v1/video_library/suggested` | Suggested video folders |

## Security Model

### API Key Auth
- Middleware checks `x-api-key` header on every request
- Timing-safe comparison (prevents brute force)
- Skipped for `/health` and `/auth/*` paths

### OAuth CSRF Protection
- State parameter: `random_hex.HMAC_signature`
- Server generates state → stores in session
- Callback validates signature before processing

### Path Traversal Guard
- File access endpoints validate paths against allowed directories
- Resolved paths must start with allowed base path

### Token Storage
- Access tokens and refresh tokens stored in SQLite
- Never logged or exposed in API responses
- Auto-refresh prevents token expiry during normal use
