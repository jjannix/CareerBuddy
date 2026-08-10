import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from '@/server/db/schema';

export function resolveDatabasePath(databasePath?: string) {
  const configured =
    databasePath ?? process.env.DATABASE_PATH ?? './data/careerbuddy.db';
  if (configured === ':memory:') return configured;
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(/* turbopackIgnore: true */ process.cwd(), configured);
}

export function createDatabase(databasePath?: string) {
  const resolvedPath = resolveDatabasePath(databasePath);
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  // Apply the busy timeout when SQLite opens the connection. Setting it after
  // journal_mode can leave concurrent Next.js workers racing without a busy
  // handler during startup.
  const sqlite = new Database(resolvedPath, { timeout: 5_000 });
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');
  sqlite.pragma('journal_mode = WAL');

  return {
    sqlite,
    db: drizzle(sqlite, { schema }),
    path: resolvedPath,
  };
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
export type DatabaseClient = DatabaseConnection['db'];
