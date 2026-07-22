# SocialAuto — AI Agent Configuration

This file tells AI assistants how to work with this project. Read this before making any changes.

---

## Project Overview

SocialAuto is a social media management dashboard. Users connect YouTube, Instagram, and TikTok accounts to see all their stats in one place.

**Stack:**
- Server: Fastify 5 + TypeScript + Drizzle ORM + SQLite (better-sqlite3)
- Client: React 19 + Vite 8 + Tailwind 4 + JSX (no TypeScript on client)
- Monorepo: npm workspaces

**Key constraint:** This must work with `npm install && npm run dev`. No Redis, no Docker, no external services.

---

## Architecture Rules

### Server (`packages/server/`)

```
src/
├── index.ts          # Entry point: Fastify setup, plugins, routes, graceful shutdown
├── config/index.ts   # Typed config from env vars (Config interface)
├── db/
│   ├── schema.ts     # Drizzle schema: tables, relations, types
│   └── index.ts      # Database connection + SQLite pragmas
├── auth/
│   ├── token-manager.ts  # Auto-refresh OAuth tokens
│   └── oauth-state.ts    # CSRF state generation/validation
├── clients/
│   ├── base.ts       # BaseApiClient: retry, timeout, typed responses
│   ├── youtube.ts    # YouTubeClient extends BaseApiClient
│   ├── instagram.ts  # InstagramClient extends BaseApiClient
│   └── tiktok.ts     # TikTokClient extends BaseApiClient
├── middleware/
│   └── index.ts      # API key auth, CORS, rate limit, path guard
├── platforms/
│   └── registry.ts   # Platform configs: auth URLs, scopes, API bases
└── routes/
    ├── health.ts     # GET /health
    ├── posts.ts      # CRUD + publish/schedule
    ├── accounts.ts   # List, delete, OAuth URL generation
    ├── dashboard.ts  # Real-time stats from platform APIs
    ├── calendar.ts   # Scheduled posts
    ├── video-library.ts  # Browse local video files
    └── oauth.ts      # OAuth callbacks (YouTube, Instagram, TikTok)
```

### Client (`packages/client/`)

```
src/
├── api.js            # All fetch calls (plain functions, no classes)
├── index.css         # Tailwind theme (dark mode custom colors)
├── pages/            # Page components (one file per route)
│   ├── DashboardPage.jsx
│   ├── AccountsPage.jsx
│   ├── CalendarPage.jsx
│   ├── VideoLibraryPage.jsx
│   └── SettingsPage.jsx
└── components/       # Reusable UI components
    ├── AccountCard.jsx
    ├── AccountFilter.jsx
    ├── KPICards.jsx
    ├── EngagementChart.jsx
    ├── AICopilot.jsx
    ├── CalendarWidget.jsx
    └── ContentTable.jsx
```

---

## Rules for Making Changes

### Server-side

1. **Routes** go in `src/routes/`. Each route file exports one function that takes `FastifyInstance`.
2. **API clients** extend `BaseApiClient`. Use `this.get()`, `this.post()`, etc. The base class handles retry, timeout, and response parsing.
3. **Database queries** use Drizzle ORM. Always use `.all()` or `.get()` — never raw SQL.
4. **Config** comes from `config/index.ts`. Access via `app.config` in routes, or import directly.
5. **Tokens** are managed by `TokenManager`. Call `tokenManager.getValidToken(account)` before using an API client.
6. **No comments** unless explicitly asked.
7. **Section dividers** use this format:
   ```typescript
   // ============================================================================
   // Section Name
   // ============================================================================
   ```

### Client-side

1. **Pages** go in `src/pages/`. One file per route. Export default function.
2. **Components** go in `src/components/`. Export default function.
3. **API calls** go in `src/api.js`. Plain async functions. No classes.
4. **State** uses `useState` + `useEffect`. No Redux, no Zustand.
5. **Styling** uses Tailwind utility classes. Custom colors are defined in `index.css` (neon-purple, neon-green, etc.).
6. **Icons** come from `lucide-react`. Import only what you need.
7. **No TypeScript** on client. Use JSX, not TSX.

### Both

1. **File naming:** `kebab-case.ts` for server, `PascalCase.jsx` for client components.
2. **Imports:** Always use `.js` extension in server imports (ESM requirement).
3. **Error handling:** Server returns `{ error: string }`. Client throws `new Error(message)`.
4. **No secrets in code.** Everything goes in `.env`.

---

## How to Verify Changes

```bash
# Typecheck (server)
npm run typecheck --workspace=packages/server

# Lint (server)
npm run lint --workspace=packages/server

# Lint (client)
npm run lint --workspace=packages/client

# Build everything
npm run build

# Run dev
npm run dev
```

---

## Common Tasks

### Add a new API endpoint

1. Create route in `packages/server/src/routes/`
2. Register it in `packages/server/src/index.ts`
3. Add fetch function in `packages/client/src/api.js`
4. Use it in a page/component

### Add a new platform

1. Add config to `packages/server/src/platforms/registry.ts`
2. Create client in `packages/server/src/clients/`
3. Add OAuth callback in `packages/server/src/routes/oauth.ts`
4. Add to platform filter in client

### Add a new database table

1. Add table to `packages/server/src/db/schema.ts`
2. Add relations
3. Add types (Account, NewAccount pattern)
4. Run `npm run db:generate --workspace=packages/server`

---

## Docs

- [Architecture](./docs/ARCHITECTURE.md) — how the system is organized
- [Design Patterns](./docs/PATTERNS.md) — patterns used in the codebase
- [Coding Style](./docs/STYLE.md) — how we write code
