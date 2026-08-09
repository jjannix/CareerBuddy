import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from '../src/server/db/factory';

async function main() {
  const connection = createDatabase();
  const backupDirectory = path.resolve(process.cwd(), 'data', 'backups');
  fs.mkdirSync(backupDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const destination = path.join(backupDirectory, `careerbuddy-${timestamp}.db`);

  try {
    await connection.sqlite.backup(destination);
    console.log(`Backup created: ${destination}`);
  } finally {
    connection.sqlite.close();
  }
}

void main().catch((error: unknown) => {
  console.error('Database backup failed.', error);
  process.exitCode = 1;
});
