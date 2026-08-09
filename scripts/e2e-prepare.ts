import fs from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDatabase } from '../src/server/db/factory';

const dataDirectory = path.resolve(process.cwd(), 'data');
const databasePath = path.resolve(dataDirectory, 'e2e.db');
const relative = path.relative(dataDirectory, databasePath);
if (relative.startsWith('..') || path.isAbsolute(relative)) {
  throw new Error('Refusing to prepare an E2E database outside data/.');
}

for (const suffix of ['', '-wal', '-shm']) {
  const candidate = databasePath + suffix;
  if (fs.existsSync(candidate)) fs.rmSync(candidate);
}

const connection = createDatabase(databasePath);
try {
  migrate(connection.db, { migrationsFolder: './drizzle' });
  console.log(`Prepared isolated E2E database: ${databasePath}`);
} finally {
  connection.sqlite.close();
}
