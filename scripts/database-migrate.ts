import 'dotenv/config';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDatabase } from '../src/server/db/factory';

const connection = createDatabase();
try {
  migrate(connection.db, { migrationsFolder: './drizzle' });
  console.log(`Migrations applied to ${connection.path}`);
} finally {
  connection.sqlite.close();
}
