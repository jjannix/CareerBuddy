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

  const sqlite = new Database(resolvedPath);
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('busy_timeout = 5000');

  return {
    sqlite,
    db: drizzle(sqlite, { schema }),
    path: resolvedPath,
  };
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
export type DatabaseClient = DatabaseConnection['db'];
