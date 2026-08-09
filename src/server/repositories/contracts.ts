import type { DatabaseClient } from '@/server/db/factory';

export interface CareerSummary {
  id: string;
  name: string;
  managedClubName: string;
  currentSeasonId: string;
  currentSeasonLabel: string;
  currencyCode: string;
}

export interface RepositoryContext {
  db: DatabaseClient;
}
