# Coding Style — SocialAuto

## General Rules

1. **No comments** unless explicitly asked by the user.
2. **No unused imports.** Remove them immediately.
3. **No `any` types.** Use proper types or `unknown`.
4. **No magic numbers.** Extract to named constants.
5. **No deep nesting.** Max 3 levels. Use early returns.

---

## Server (TypeScript)

### Formatting

- **Semicolons:** Yes
- **Single quotes:** Yes
- **Trailing commas:** Yes
- **Indentation:** 2 spaces
- **Max line length:** No hard limit, but prefer < 100 chars

### Naming

| Element | Convention | Example |
|---------|-----------|---------|
| Files | `kebab-case.ts` | `token-manager.ts` |
| Variables | `camelCase` | `accessToken` |
| Functions | `camelCase` | `getChannelInfo()` |
| Classes | `PascalCase` | `YouTubeClient` |
| Interfaces | `PascalCase` | `ApiResponse<T>` |
| Types | `PascalCase` | `Account`, `PostStatus` |
| Constants | `camelCase` | `skipPaths` |
| DB columns | `snake_case` | `created_at` |
| DB tables | `snake_case` | `platform_posts` |
| Env vars | `UPPER_SNAKE_CASE` | `YOUTUBE_CLIENT_ID` |

### Imports

```typescript
// Always use .js extension (ESM requirement)
import { config } from './config/index.js';
import { accounts } from '../db/schema.js';
import type { FastifyInstance } from 'fastify';

// Type-only imports use 'type' keyword
import type { ApiResponse } from './base.js';
import { eq, desc } from 'drizzle-orm';
```

### Types

```typescript
// Use 'readonly' on interface properties
interface Config {
  readonly server: {
    readonly port: number;
  };
}

// Use type inference from Drizzle schema
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;

// Use generics on route handlers
app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
  const { id } = request.params;
});
```

### Error Handling

```typescript
// Always return typed errors
return reply.status(404).send({ error: 'Post not found' });
return reply.status(400).send({ error: 'videoPath is required' });

// Never throw raw strings
throw new Error('Something went wrong');  // ✅
throw 'Something went wrong';             // ❌

// Use NonRetryableError for client errors (4xx)
if (response.status >= 400 && response.status < 500) {
  throw new NonRetryableError(error.message, response.status, error.details);
}
```

### Database Queries

```typescript
// Always use .all() or .get()
const allPosts = await app.db.select().from(posts).all();
const post = await app.db.select().from(posts).where(eq(posts.id, 1)).get();

// Never use raw SQL
await app.db.execute('SELECT * FROM posts');  // ❌

// Use Drizzle operators for conditions
import { eq, desc, and, lt, inArray } from 'drizzle-orm';

const filtered = await app.db
  .select()
  .from(posts)
  .where(and(eq(posts.status, 'published'), lt(posts.createdAt, date)))
  .orderBy(desc(posts.createdAt))
  .limit(10)
  .all();
```

### Section Dividers

```typescript
// ============================================================================
// Section Name
// ============================================================================
```

Use between:
- Route definitions
- Type definition groups
- Configuration sections
- Helper function blocks

---

## Client (JSX)

### Formatting

- **Semicolons:** No
- **Single quotes:** No (use double quotes in JSX attributes, single in JS)
- **Trailing commas:** Yes
- **Indentation:** 2 spaces

### Naming

| Element | Convention | Example |
|---------|-----------|---------|
| Files | `PascalCase.jsx` | `AccountCard.jsx` |
| Components | `PascalCase` | `AccountCard` |
| Functions | `camelCase` | `loadData` |
| Variables | `camelCase` | `selectedPlatform` |
| CSS classes | Tailwind utilities | `bg-neon-purple/15` |

### Component Structure

```jsx
import { useState, useEffect } from 'react'
import { SomeIcon } from 'lucide-react'

export default function ComponentName({ prop1, prop2 }) {
  const [state, setState] = useState(initialValue)

  useEffect(() => { /* side effect */ }, [])

  return (
    <div className="tailwind-classes">
      {/* JSX content */}
    </div>
  )
}
```

### JSX Rules

```jsx
// Always use className, not class
<div className="bg-surface">  // ✅
<div class="bg-surface">      // ❌

// Use lucide-react icons
import { Video, Camera } from 'lucide-react'
<Video size={20} className="text-neon-purple" />

// Conditional classes with template literals
className={`base-class ${isActive ? 'active-class' : 'inactive-class'}`}

// Or with ternary
className={
  isActive
    ? 'bg-neon-purple text-white'
    : 'bg-surface text-text-secondary'
}
```

### API Calls

```javascript
// api.js — plain functions, no classes
const API_BASE = '/api/v1'

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`)
  if (!res.ok) throw new Error('Failed to fetch dashboard')
  return res.json()
}

// In components:
import { fetchDashboard } from '../api'

const result = await fetchDashboard()
```

### Tailwind Custom Colors

Available in `index.css`:

| Color | Value | Usage |
|-------|-------|-------|
| `onyx` | `#0a0a0f` | Page background |
| `surface` | `#12121a` | Card background |
| `surface-2` | `#1a1a26` | Nested card |
| `surface-3` | `#22222e` | Badge background |
| `border` | `#2a2a3a` | Default border |
| `border-light` | `#3a3a4e` | Hover border |
| `text-primary` | `#f0f0f5` | Main text |
| `text-secondary` | `#8888a0` | Secondary text |
| `text-muted` | `#55556a` | Muted text |
| `neon-purple` | `#a855f7` | Primary accent |
| `neon-cyan` | `#06b6d4` | Info accent |
| `neon-green` | `#22c55e` | Success accent |
| `neon-pink` | `#ec4899` | Alert accent |
| `neon-red` | `#ef4444` | Error accent |
| `neon-yellow` | `#eab308` | Warning accent |

Dim versions (for backgrounds):
- `neon-purple-dim`: `rgba(168, 85, 247, 0.15)`
- `neon-green-dim`: `rgba(34, 197, 94, 0.12)`

### State Management

```jsx
// Use useState + useEffect only. No Redux, no Zustand.

const [data, setData] = useState(null)
const [loading, setLoading] = useState(true)
const [error, setError] = useState(null)

const loadData = async () => {
  try {
    setLoading(true)
    const result = await fetchSomething()
    setData(result)
    setError(null)
  } catch (err) {
    setError(err.message)
  } finally {
    setLoading(false)
  }
}
```

---

## Commit Messages

Format:
```
<type>: <description>
```

Types:
- `feat:` — new feature
- `fix:` — bug fix
- `docs:` — documentation only
- `style:` — formatting, no code change
- `refactor:` — restructuring without behavior change
- `test:` — adding tests
- `chore:` — build, config, dependencies

Examples:
```
feat: add TikTok OAuth flow
fix: token refresh timeout handling
docs: update README with setup steps
refactor: extract platform config to registry
```
