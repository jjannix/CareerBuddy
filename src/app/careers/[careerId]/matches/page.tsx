import { ArrowRight, CalendarPlus, Crosshair } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { formatDateOnly } from '@/lib/dates';
import { getDashboardData } from '@/server/queries/analytics-queries';
import { listMatches } from '@/server/queries/match-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Match Centre' };

function resultTone(goalsFor: number, goalsAgainst: number) {
  return goalsFor > goalsAgainst
    ? ('positive' as const)
    : goalsFor < goalsAgainst
      ? ('danger' as const)
      : ('warning' as const);
}

function resultCode(goalsFor: number, goalsAgainst: number) {
  return goalsFor > goalsAgainst ? 'W' : goalsFor < goalsAgainst ? 'L' : 'D';
}

export default async function MatchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const [rows, dashboard] = await Promise.all([
    listMatches(context.career.id, context.selectedSeason.id),
    getDashboardData(context.career.id, context.selectedSeason.id),
  ]);
  const seasonQuery = '?season=' + context.selectedSeason.id;
  const careerRoot = '/careers/' + context.career.id;
  const latest = rows[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Results archive'}
        title="Match Centre"
        description="Record the result quickly, then return only when more detail is useful."
        actions={
          <ButtonLink href={careerRoot + '/matches/new' + seasonQuery}>
            <CalendarPlus className="size-4" aria-hidden />
            Record result
          </ButtonLink>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={Crosshair}
          title="No matches recorded"
          description="Record a result with exactly eleven starters. The previous lineup will become the starting point for the next match."
          action={
            <ButtonLink href={careerRoot + '/matches/new' + seasonQuery}>
              Record the first result
            </ButtonLink>
          }
        />
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
            <Card className="overflow-hidden">
              <div className="border-border flex items-center justify-between border-b px-5 py-4">
                <div>
                  <p className="operation-label">Latest result</p>
                  <p className="text-muted mt-1 text-xs">
                    {latest?.competitionName}
                  </p>
                </div>
                {latest ? (
                  <Badge
                    tone={resultTone(latest.goalsFor, latest.goalsAgainst)}
                  >
                    {resultCode(latest.goalsFor, latest.goalsAgainst)}
                  </Badge>
                ) : null}
              </div>
              {latest ? (
                <Link
                  href={careerRoot + '/matches/' + latest.id + seasonQuery}
                  className="pressable hover-row block px-5 py-7 sm:px-7"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-subtle font-mono text-[10px] tracking-[0.1em] uppercase">
                        {formatDateOnly(latest.playedOn)} · {latest.venue}
                      </p>
                      <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em]">
                        {context.career.managedClubName}
                        <span className="text-subtle px-2 font-normal">
                          {' '}
                          v{' '}
                        </span>
                        {latest.opponentName}
                      </h2>
                      <p className="text-muted mt-2 text-xs">
                        {latest.formationLabel} · Open full match report
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular text-4xl font-semibold tracking-[-0.08em]">
                        {latest.goalsFor}
                        <span className="text-subtle px-2">:</span>
                        {latest.goalsAgainst}
                      </span>
                      <ArrowRight className="text-subtle size-4" aria-hidden />
                    </div>
                  </div>
                </Link>
              ) : null}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-border border-b px-5 py-4">
                <p className="operation-label">Season brief</p>
                <p className="text-muted mt-1 text-xs">
                  Recorded performance only
                </p>
              </div>
              <div className="grid grid-cols-3">
                {[
                  { label: 'Played', value: dashboard.record.games },
                  {
                    label: 'Record',
                    value:
                      dashboard.record.wins +
                      '-' +
                      dashboard.record.draws +
                      '-' +
                      dashboard.record.losses,
                  },
                  {
                    label: 'PPG',
                    value:
                      dashboard.record.ppg === null
                        ? '—'
                        : dashboard.record.ppg.toFixed(2),
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="border-border border-r px-4 py-4 last:border-r-0"
                  >
                    <p className="operation-label">{item.label}</p>
                    <p className="tabular mt-2 text-lg font-semibold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
              <div className="border-border border-t px-5 py-4">
                <p className="operation-label mb-3">Recent run</p>
                <div className="flex gap-2">
                  {dashboard.recentForm.map((match) => (
                    <span
                      key={match.id}
                      className={
                        match.result === 'W'
                          ? 'border-positive/35 bg-positive-soft text-positive grid size-8 place-items-center rounded-sm border font-mono text-xs font-bold'
                          : match.result === 'D'
                            ? 'border-warning/35 bg-warning-soft text-warning grid size-8 place-items-center rounded-sm border font-mono text-xs font-bold'
                            : 'border-danger/35 bg-danger-soft text-danger grid size-8 place-items-center rounded-sm border font-mono text-xs font-bold'
                      }
                    >
                      {match.result}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="operation-label">Match log</p>
                <h2 className="mt-1 text-lg font-semibold">
                  Recorded fixtures
                </h2>
              </div>
              <Badge tone="neutral">{rows.length} matches</Badge>
            </div>
            <Card className="overflow-hidden">
              <div className="divide-border divide-y">
                {rows.map((match) => (
                  <Link
                    key={match.id}
                    href={careerRoot + '/matches/' + match.id + seasonQuery}
                    className="pressable hover-row grid grid-cols-[4px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[4px_100px_minmax(0,1fr)_auto]"
                  >
                    <span
                      className={
                        match.goalsFor > match.goalsAgainst
                          ? 'bg-positive h-9 w-1 rounded-full'
                          : match.goalsFor < match.goalsAgainst
                            ? 'bg-danger h-9 w-1 rounded-full'
                            : 'bg-warning h-9 w-1 rounded-full'
                      }
                      aria-hidden
                    />
                    <div className="hidden sm:block">
                      <p className="text-muted text-xs">
                        {formatDateOnly(match.playedOn)}
                      </p>
                      <p className="text-subtle mt-1 font-mono text-[9px] uppercase">
                        {match.venue}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={resultTone(match.goalsFor, match.goalsAgainst)}
                        >
                          {resultCode(match.goalsFor, match.goalsAgainst)}
                        </Badge>
                        <p className="truncate text-sm font-semibold">
                          {match.opponentName}
                        </p>
                      </div>
                      <p className="text-subtle mt-1 truncate text-xs">
                        <span className="sm:hidden">
                          {formatDateOnly(match.playedOn)} ·{' '}
                        </span>
                        {match.competitionName} · {match.formationLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular text-lg font-semibold">
                        {match.goalsFor}
                        <span className="text-subtle px-1.5">:</span>
                        {match.goalsAgainst}
                      </span>
                      <ArrowRight
                        className="text-subtle hidden size-3.5 sm:block"
                        aria-hidden
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
