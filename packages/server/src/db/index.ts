import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import Database, { type Database as DatabaseType } from 'better-sqlite3';
import * as schema from './schema.js';

export type DrizzleDB = BetterSQLite3Database<typeof schema>;
export type SqliteDB = DatabaseType;

export function createDatabase(dbPath: string): { db: DrizzleDB; sqlite: SqliteDB } {
  mkdirSync(dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath);
  
  // ============================================================================
  // Performance Pragmas
  // ============================================================================
  sqlite.pragma('journal_mode = WAL');           // Concurrent reads during writes
  sqlite.pragma('synchronous = NORMAL');          // ~2x faster writes (safe with WAL)
  sqlite.pragma('busy_timeout = 5000');          // Wait 5s for locks instead of failing
  sqlite.pragma('cache_size = -64000');          // 64MB page cache (default: 2MB)
  sqlite.pragma('temp_store = MEMORY');           // Temp tables in RAM
  sqlite.pragma('mmap_size = 268435456');        // 256MB memory-mapped I/O
  sqlite.pragma('journal_size_limit = 67108864'); // Cap WAL file at 64MB
  
  // ============================================================================
  // Data Integrity
  // ============================================================================
  sqlite.pragma('foreign_keys = ON');
  
  const db = drizzle(sqlite, { schema });
  
  return { db, sqlite };
}
