import 'server-only';

import { createDatabase } from '@/server/db/factory';

const globalDatabase = globalThis as typeof globalThis & {
  careerBuddyDatabase?: ReturnType<typeof createDatabase>;
};

export const database = globalDatabase.careerBuddyDatabase ?? createDatabase();

if (process.env.NODE_ENV !== 'production') {
  globalDatabase.careerBuddyDatabase = database;
}

export const db = database.db;
