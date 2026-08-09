import { ArrowRight, Database, FolderPlus, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/layout/brand';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { listCareers } from '@/server/queries/career-queries';

export const dynamic = 'force-dynamic';

function databaseIsUninitialized(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes('no such table') ||
      error.message.includes('SQLITE_CANTOPEN'))
  );
}

export default async function CareerSelectorPage() {
  let careers: Awaited<ReturnType<typeof listCareers>> = [];
  let databaseReady = true;
  try {
    careers = await listCareers();
  } catch (error) {
    if (!databaseIsUninitialized(error)) throw error;
    databaseReady = false;
  }

  return (
    <main className="min-h-screen">
      <header className="border-border border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-7">
          <Brand />
          <Badge tone="neutral">Local · v0.1</Badge>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-7 sm:py-16">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-positive mb-2 text-xs font-semibold tracking-[0.15em] uppercase">
              Your save universe
            </p>
            <h1 className="max-w-xl text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
              Every season, one clear record.
            </h1>
            <p className="text-muted mt-3 max-w-xl text-sm leading-6">
              CareerBuddy keeps squad history, matches, development and
              recruitment in a private SQLite database on this computer.
            </p>
          </div>
          {databaseReady && careers.length > 0 ? (
            <ButtonLink href="/careers/new">
              <FolderPlus className="size-4" aria-hidden />
              New career
            </ButtonLink>
          ) : null}
        </div>

        {!databaseReady ? (
          <Card className="border-warning/30 bg-warning-soft p-6 sm:p-8">
            <Database className="text-warning mb-5 size-8" aria-hidden />
            <h2 className="text-lg font-semibold">Initialize the database</h2>
            <p className="text-muted mt-2 max-w-2xl text-sm leading-6">
              From the project directory, run{' '}
              <code className="bg-background text-foreground rounded px-1.5 py-0.5 font-mono text-xs">
                npm run db:migrate
              </code>
              , then reload this page. CareerBuddy never creates or seeds data
              during install or startup.
            </p>
          </Card>
        ) : careers.length === 0 ? (
          <EmptyState
            icon={FolderPlus}
            title="Start your first career"
            description="Create the managed club and opening season. The application stays empty until you add your own records or explicitly run the fictional development seed."
            action={
              <ButtonLink href="/careers/new">
                Create a career
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {careers.map((career) => (
              <Card
                key={career.id}
                className="hover-border p-5 transition-[border-color] duration-150"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="border-positive/25 bg-positive-soft text-positive grid size-11 place-items-center rounded-xl border font-mono text-sm font-semibold">
                    {career.managedClubName
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((word) => word[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                  <Badge tone="positive">{career.currentSeasonLabel}</Badge>
                </div>
                <h2 className="mt-5 text-lg font-semibold">{career.name}</h2>
                <p className="text-muted mt-1 text-sm">
                  {career.managedClubName}
                  {career.managerName ? ` · ${career.managerName}` : ''}
                </p>
                <ButtonLink
                  href={`/careers/${career.id}/overview?season=${career.currentSeasonId}`}
                  variant="secondary"
                  size="sm"
                  className="mt-5"
                >
                  Open career
                  <ArrowRight className="size-3.5" aria-hidden />
                </ButtonLink>
              </Card>
            ))}
          </div>
        )}

        <div className="text-subtle mt-10 flex items-center gap-2 text-xs">
          <ShieldCheck className="size-4" aria-hidden />
          No accounts, telemetry, or external network API.
        </div>
      </div>
    </main>
  );
}
