import {
  ArrowDownRight,
  ArrowUpRight,
  CircleDollarSign,
  Goal,
  MapPin,
  Plus,
  Trophy,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { formatMoney } from '@/lib/money';
import { getDashboardData } from '@/server/queries/analytics-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Overview' };

function recordLine(record: {
  games: number;
  wins: number;
  draws: number;
  losses: number;
}) {
  return `${record.games} played · ${record.wins}W ${record.draws}D ${record.losses}L`;
}

export default async function OverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const data = await getDashboardData(
    context.career.id,
    context.selectedSeason.id,
  );
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label}
        title={context.career.managedClubName}
        description="Current-season figures from your recorded matches, appearances, snapshots, and transfers."
        actions={
          <ButtonLink
            href={`/careers/${context.career.id}/matches/new${seasonQuery}`}
          >
            <Plus className="size-4" aria-hidden />
            Record match
          </ButtonLink>
        }
      />

      <section
        aria-label="Season summary"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Recorded matches"
          value={data.record.games}
          detail={recordLine(data.record)}
          icon={Trophy}
        />
        <StatCard
          label="Goals"
          value={`${data.record.goalsFor}–${data.record.goalsAgainst}`}
          detail={`${data.record.goalDifference >= 0 ? '+' : ''}${data.record.goalDifference} goal difference`}
          icon={Goal}
          tone={data.record.goalDifference > 0 ? 'positive' : 'neutral'}
        />
        <StatCard
          label="Points per game"
          value={data.record.ppg === null ? '—' : data.record.ppg.toFixed(2)}
          detail={
            data.record.games === 0
              ? 'No recorded matches'
              : `${data.record.points} points from recorded matches`
          }
          icon={ArrowUpRight}
          tone="positive"
        />
        <StatCard
          label="Current budget"
          value={formatMoney(
            data.season.currentTransferBudget,
            context.career.currencyCode,
          )}
          detail="Manually synchronized"
          icon={CircleDollarSign}
        />
      </section>

      {data.record.games === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No matches recorded this season"
          description="Add the first result with an eleven-player starting lineup. This dashboard will update immediately from that saved record."
          action={
            <ButtonLink
              href={`/careers/${context.career.id}/matches/new${seasonQuery}`}
            >
              Record the first match
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Recent form</h2>
                <p className="text-subtle mt-1 text-xs">
                  Latest five recorded matches
                </p>
              </div>
              <Badge tone="neutral">{recordLine(data.record)}</Badge>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {data.recentForm.map((match) => (
                  <span
                    key={match.id}
                    title={`${match.playedOn}: ${match.goalsFor}–${match.goalsAgainst}`}
                    className={
                      match.result === 'W'
                        ? 'border-positive/30 bg-positive-soft text-positive grid size-10 place-items-center rounded-lg border font-mono text-sm font-bold'
                        : match.result === 'D'
                          ? 'border-warning/30 bg-warning-soft text-warning grid size-10 place-items-center rounded-lg border font-mono text-sm font-bold'
                          : 'border-danger/30 bg-danger-soft text-danger grid size-10 place-items-center rounded-lg border font-mono text-sm font-bold'
                    }
                  >
                    {match.result}
                  </span>
                ))}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { label: 'Home', record: data.venue.home },
                  { label: 'Away', record: data.venue.away },
                ].map(({ label, record }) => (
                  <div
                    key={label}
                    className="border-border bg-surface-soft rounded-lg border p-3"
                  >
                    <p className="text-muted flex items-center gap-1.5 text-xs">
                      <MapPin className="size-3.5" aria-hidden />
                      {label}
                    </p>
                    <p className="tabular mt-3 text-lg font-semibold">
                      {record.wins}W · {record.draws}D · {record.losses}L
                    </p>
                    <p className="text-subtle mt-1 text-[11px]">
                      {record.ppg === null
                        ? 'No sample'
                        : `${record.ppg.toFixed(2)} PPG · ${record.games} matches`}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">Contributors</h2>
              <p className="text-subtle mt-1 text-xs">
                From recorded appearances
              </p>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
              <div>
                <p className="text-subtle mb-2 text-[11px] font-semibold tracking-wide uppercase">
                  Goals
                </p>
                {data.topScorers.length ? (
                  <div className="space-y-2">
                    {data.topScorers.slice(0, 3).map((row, index) => (
                      <div
                        key={row.player.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted truncate">
                          {index + 1}. {row.player.name}
                        </span>
                        <span className="tabular font-semibold">
                          {row.goals}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-subtle text-sm">No scorers recorded.</p>
                )}
              </div>
              <div>
                <p className="text-subtle mb-2 text-[11px] font-semibold tracking-wide uppercase">
                  Assists
                </p>
                {data.topAssisters.length ? (
                  <div className="space-y-2">
                    {data.topAssisters.slice(0, 3).map((row, index) => (
                      <div
                        key={row.player.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted truncate">
                          {index + 1}. {row.player.name}
                        </span>
                        <span className="tabular font-semibold">
                          {row.assists}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-subtle text-sm">No assists recorded.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Development signal</h2>
            <p className="text-subtle mt-1 text-xs">
              Earliest-to-latest OVR change in this season
            </p>
          </CardHeader>
          <CardContent>
            {data.mostImproved ? (
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold">
                    {data.mostImproved.player.name}
                  </p>
                  <p className="text-muted mt-1 text-xs">
                    {data.mostImproved.from.recordedOn} to{' '}
                    {data.mostImproved.to.recordedOn}
                  </p>
                </div>
                <Badge tone="positive" className="tabular text-sm">
                  +{data.mostImproved.improvement} OVR
                </Badge>
              </div>
            ) : (
              <p className="text-muted text-sm leading-6">
                Record at least two distinct dated snapshots for a player in
                this season.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Transfer position</h2>
            <p className="text-subtle mt-1 text-xs">
              Budget stays manually synchronized
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-subtle text-[11px]">Spend</p>
                <p className="tabular mt-1 text-sm font-semibold">
                  {formatMoney(
                    data.transferSummary.spending,
                    context.career.currencyCode,
                  )}
                </p>
              </div>
              <div>
                <p className="text-subtle text-[11px]">Income</p>
                <p className="tabular text-positive mt-1 text-sm font-semibold">
                  {formatMoney(
                    data.transferSummary.income,
                    context.career.currencyCode,
                  )}
                </p>
              </div>
              <div>
                <p className="text-subtle text-[11px]">Net spend</p>
                <p className="tabular mt-1 flex items-center gap-1 text-sm font-semibold">
                  {data.transferSummary.netSpend >= 0 ? (
                    <ArrowDownRight className="text-warning size-3.5" />
                  ) : (
                    <ArrowUpRight className="text-positive size-3.5" />
                  )}
                  {formatMoney(
                    Math.abs(data.transferSummary.netSpend),
                    context.career.currencyCode,
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
