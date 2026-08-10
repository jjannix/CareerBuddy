import 'server-only';

import { createDatabase } from '@/server/db/factory';

const globalDatabase = globalThis as typeof globalThis & {
  careerBuddyDatabase?: ReturnType<typeof createDatabase>;
};

let localDatabase: ReturnType<typeof createDatabase> | undefined;

export function getDatabase() {
  if (localDatabase) return localDatabase;

  localDatabase = globalDatabase.careerBuddyDatabase ?? createDatabase();
  if (process.env.NODE_ENV !== 'production') {
    globalDatabase.careerBuddyDatabase = localDatabase;
  }

  return localDatabase;
}

export function getDb() {
  return getDatabase().db;
}
