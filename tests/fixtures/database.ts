import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDatabase } from '@/server/db/factory';

export function createTestDatabase() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'careerbuddy-test-'));
  const file = path.join(directory, 'test.db');
  const connection = createDatabase(file);
  migrate(connection.db, { migrationsFolder: './drizzle' });

  return {
    ...connection,
    cleanup() {
      connection.sqlite.close();
      fs.rmSync(directory, { recursive: true, force: true });
    },
  };
}
