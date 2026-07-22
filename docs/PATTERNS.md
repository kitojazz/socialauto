# Design Patterns — SocialAuto

## Server Patterns

### 1. Abstract Base Client + Inheritance

Every platform API client extends `BaseApiClient`. The base class handles:
- HTTP requests with timeout
- Retry with exponential backoff + jitter
- Response parsing (JSON or text)
- Typed error handling (NonRetryableError for 4xx)

```typescript
// base.ts
export abstract class BaseApiClient {
  protected async get<T>(path, query?): Promise<ApiResponse<T>> { ... }
  protected async post<T>(path, body?, headers?): Promise<ApiResponse<T>> { ... }
}

// youtube.ts
export class YouTubeClient extends BaseApiClient {
  constructor(accessToken: string) {
    super({
      baseUrl: PlatformRegistry.youtube.apiBaseUrl,
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 30_000,
    });
  }

  async getChannelInfo(): Promise<ApiResponse<YouTubeChannelInfo>> {
    const response = await this.get<{ items: [...] }>('/channels', { ... });
    // Transform API response → domain type
    return { ...response, data: transformChannel(response.data.items[0]) };
  }
}
```

**When to use:** Any new platform integration (TikTok, LinkedIn, Threads).

### 2. Typed API Response Wrapper

All API client methods return `ApiResponse<T>`:

```typescript
interface ApiResponse<T> {
  ok: boolean;       // true if HTTP 2xx
  status: number;    // HTTP status code
  data: T;           // Parsed response body
  headers: Record<string, string>;
}
```

**Why:** Forces callers to handle errors. No accidental `response.whatever` on undefined.

### 3. Config Schema Pattern

Single source of truth for all environment variables:

```typescript
// config/index.ts
export interface Config {
  readonly server: { port: number; host: string; env: string; };
  readonly database: { path: string; };
  readonly oauth: { youtube: { clientId: string; clientSecret: string; }; ... };
  readonly security: { apiKey: string; };
}

export const config: Config = {
  server: {
    port: getEnvInt('PORT', 3026),
    ...
  },
} as const;
```

**Rules:**
- `readonly` on everything
- `as const` on the export
- Helper functions: `getEnv(key, default)`, `getEnvInt(key, default)`
- Special validation for `apiKey` (required in production)

### 4. Drizzle ORM Schema Pattern

Tables defined with strict types, relations, and indexes:

```typescript
export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  platform: text('platform', { enum: ['youtube', 'instagram', 'tiktok'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('idx_accounts_platform').on(table.platform),
  uniqueIndex('idx_accounts_platform_user').on(table.platform, table.platformUserId),
]);

// Types inferred from schema
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
```

**Rules:**
- snake_case for DB column names, camelCase for TypeScript
- `$defaultFn(() => new Date())` for timestamps
- Indexes on foreign keys and frequently queried columns
- Relations defined separately from tables

### 5. Route Module Pattern

Each route file exports one function:

```typescript
export async function postsRoutes(app: FastifyInstance): Promise<void> {
  // GET /
  app.get('/', async (request, reply) => { ... });

  // GET /:id
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => { ... });

  // POST /
  app.post('/', async (request, reply) => { ... });
}
```

**Rules:**
- Generic type params on route handlers: `app.get<{ Params: { id: string } }>`
- Return `reply.send({ data })` or `reply.send({ error: 'message' })`
- Use `app.db` for database access
- Use `app.config` for configuration
- Section dividers between routes:
  ```typescript
  // ============================================================================
  // GET /api/v1/posts
  // ============================================================================
  ```

### 6. Token Manager Pattern

Centralized token lifecycle management:

```typescript
const tokenManager = new TokenManager(db);
const validToken = await tokenManager.getValidToken(account);
// If expired → auto-refresh → update DB → return new token
// If valid → return existing token
```

**Why:** Every API client needs a valid token. Don't duplicate refresh logic.

### 7. Fastify Decorator Pattern (Dependency Injection)

Services attached to Fastify instance:

```typescript
app.decorate('db', db);
app.decorate('tokenManager', tokenManager);
app.decorate('config', config);

// In routes:
app.get('/', async (request, reply) => {
  const data = await app.db.select().from(posts).all();
  // Access config:
  const limit = app.config.limits.postsPerPage;
});
```

**Type augmentation** in `index.ts`:
```typescript
declare module 'fastify' {
  interface FastifyInstance {
    db: DrizzleDB;
    tokenManager: TokenManager;
    config: typeof config;
  }
}
```

---

## Client Patterns

### 8. Page Component Pattern

Every page follows this structure:

```jsx
export default function SomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { loadData() }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await fetchSomething();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} onRetry={loadData} />;

  return <div>{/* Page content */}</div>;
}
```

### 9. API Call Pattern

Plain functions in `api.js`. No classes, no instances:

```javascript
const API_BASE = '/api/v1';

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`);
  if (!res.ok) throw new Error('Failed to fetch dashboard');
  return res.json();
}

export async function fetchPosts() {
  const res = await fetch(`${API_BASE}/posts`);
  if (!res.ok) throw new Error('Failed to fetch posts');
  const json = await res.json();
  return json.data;  // Unwrap .data for list endpoints
}
```

**Rules:**
- `fetchDashboard()` returns full response (has `.accounts` and `.summary`)
- `fetchPosts()` returns `.data` array (unwrapped)
- Always `throw new Error()` on failure
- No authorization headers (Vite proxy injects API key)

### 10. Component Composition Pattern

Components receive data as props, never fetch:

```jsx
// Parent (page)
<AccountFilter accounts={accounts} selected={selected} onSelect={setSelected} />
<KPICards data={kpiData} />

// Child (component)
export default function KPICards({ data }) {
  return (
    <div className="grid grid-cols-4 gap-4">
      {data.map(kpi => <KPICard key={kpi.id} {...kpi} />)}
    </div>
  );
}
```

### 11. Platform Config Object Pattern

Platform-specific styles and config in a single object:

```jsx
const platformStyles = {
  youtube: {
    icon: Video,
    label: 'YouTube',
    color: 'text-red-400',
    bg: 'bg-red-500/15',
    gradient: 'from-red-600 to-red-500',
    border: 'border-red-500/30',
    description: 'Videos, Shorts y transmisiones',
  },
  instagram: { ... },
  tiktok: { ... },
};
```

**Why:** Single place to update platform branding. Components just look up the config.

### 12. Toast Notification Pattern

In-page toast for OAuth results:

```jsx
const [toast, setToast] = useState(null);

// Detect OAuth redirect
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const success = params.get('oauth_success');
  if (success) {
    setToast({ type: 'success', message: 'Conectado!' });
    window.history.replaceState({}, '', '/accounts');
    setTimeout(() => setToast(null), 5000);
  }
}, []);

// Render
{toast && <div className={`... ${toast.type}`}>{toast.message}</div>}
```

---

## Shared Patterns

### 13. Error Handling Contract

**Server:**
```typescript
// Success
return reply.send({ data: result });
return reply.status(201).send(created);

// Error
return reply.status(404).send({ error: 'Post not found' });
return reply.status(400).send({ error: 'videoPath is required' });
```

**Client:**
```javascript
const res = await fetch(url);
if (!res.ok) {
  const err = await res.json();
  throw new Error(err.error || 'Something went wrong');
}
```

### 14. Type Inference from Schema

Never define types manually when Drizzle can infer them:

```typescript
// schema.ts
export type Account = typeof accounts.$inferSelect;      // SELECT type
export type NewAccount = typeof accounts.$inferInsert;    // INSERT type

// Usage
const account: Account = await db.select().from(accounts).where(...).get();
```

### 15. Section Divider Pattern

Visual separation in all server files:

```typescript
// ============================================================================
// Section Name
// ============================================================================
```

Used for:
- Route groups
- Type definitions
- Helper functions
- Configuration sections
