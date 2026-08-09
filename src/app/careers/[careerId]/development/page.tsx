import { ArrowRight, TrendingUp } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { calculateDevelopmentTrend } from '@/domain/analytics';
import { getDevelopmentOverview } from '@/server/queries/analytics-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Player Lab' };

export default async function DevelopmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const data = await getDevelopmentOverview(
    context.career.id,
    context.selectedSeason.id,
  );
  const developmentRows = data.players.map((player) => ({
    player,
    trend: calculateDevelopmentTrend(
      data.snapshots.filter((snapshot) => snapshot.playerId === player.id),
    ),
  }));
  const trendRows = developmentRows
    .filter((row) => row.trend.sufficient)
    .sort((left, right) => {
      const leftDelta = left.trend.sufficient
        ? left.trend.deltas.overall
        : -999;
      const rightDelta = right.trend.sufficient
        ? right.trend.deltas.overall
        : -999;
      return (
        rightDelta - leftDelta ||
        left.player.name.localeCompare(right.player.name)
      );
    });
  const awaitingRows = developmentRows
    .filter((row) => !row.trend.sufficient)
    .sort((left, right) => left.player.name.localeCompare(right.player.name));
  const seasonQuery = '?season=' + context.selectedSeason.id;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Observed development'}
        title="Player Lab"
        description="Track what changed, when it changed, and where the evidence is still incomplete."
      />

      {developmentRows.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No players to track yet"
          description="Add a squad player, then record another dated snapshot when their attributes change."
        />
      ) : (
        <>
          {data.mostImproved ? (
            <Card className="border-positive/25 bg-positive-soft p-5 sm:p-6">
              <p className="text-positive text-[11px] font-semibold tracking-[0.13em] uppercase">
                Most improved · observed
              </p>
              <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-2xl font-semibold tracking-[-0.035em]">
                    {data.mostImproved.player.name}
                  </h2>
                  <p className="text-muted mt-1 text-sm">
                    {data.mostImproved.from.recordedOn} →{' '}
                    {data.mostImproved.to.recordedOn}
                  </p>
                </div>
                <Badge tone="positive" className="tabular text-base">
                  +{data.mostImproved.improvement} OVR
                </Badge>
              </div>
            </Card>
          ) : (
            <Card className="p-5 sm:p-6">
              <p className="text-sm font-semibold">
                Trends start with a second snapshot
              </p>
              <p className="text-muted mt-1 max-w-2xl text-sm leading-6">
                The first snapshot is the baseline. Record one more dated
                observation for any player to unlock deltas and velocity.
              </p>
            </Card>
          )}

          {trendRows.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {trendRows.map(({ player, trend }) =>
                trend.sufficient ? (
                  <Link
                    key={player.id}
                    href={
                      '/careers/' +
                      context.career.id +
                      '/squad/' +
                      player.id +
                      seasonQuery
                    }
                    className="pressable hover-border border-border bg-surface rounded-xl border p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-semibold">{player.name}</h2>
                        <p className="text-subtle mt-1 text-xs">
                          {trend.snapshots.length} snapshots
                        </p>
                      </div>
                      <Badge
                        tone={trend.deltas.overall >= 0 ? 'positive' : 'danger'}
                        className="tabular"
                      >
                        {trend.deltas.overall >= 0 ? '+' : ''}
                        {trend.deltas.overall} OVR
                      </Badge>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-subtle text-[10px]">From</p>
                        <p className="tabular mt-1 text-sm font-semibold">
                          {trend.fromSnapshot.overall}
                        </p>
                      </div>
                      <div>
                        <p className="text-subtle text-[10px]">Latest</p>
                        <p className="tabular mt-1 text-sm font-semibold">
                          {trend.toSnapshot.overall}
                        </p>
                      </div>
                      <div>
                        <p className="text-subtle text-[10px]">Per week</p>
                        <p className="tabular mt-1 text-sm font-semibold">
                          {trend.overallPerWeek.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <p className="text-cyan mt-4 flex items-center justify-end gap-1 text-xs font-semibold">
                      Player detail
                      <ArrowRight className="size-3" aria-hidden />
                    </p>
                  </Link>
                ) : null,
              )}
            </div>
          ) : null}

          {awaitingRows.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="border-border flex items-start justify-between gap-4 border-b p-5">
                <div>
                  <h2 className="text-sm font-semibold">
                    Needs another snapshot
                  </h2>
                  <p className="text-muted mt-1 text-xs">
                    Kept compact until there is enough data to show a trend.
                  </p>
                </div>
                <Badge tone="neutral">{awaitingRows.length}</Badge>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3">
                {awaitingRows.map(({ player, trend }) => (
                  <Link
                    key={player.id}
                    href={
                      '/careers/' +
                      context.career.id +
                      '/squad/' +
                      player.id +
                      seasonQuery +
                      '#new-snapshot'
                    }
                    className="pressable border-border hover:bg-surface-soft flex min-w-0 items-center justify-between gap-3 border-b p-4 sm:border-r"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {player.name}
                      </span>
                      <span className="text-subtle mt-0.5 block text-xs">
                        {trend.snapshots.length === 0
                          ? 'No snapshot yet'
                          : 'Baseline recorded'}
                      </span>
                    </span>
                    <ArrowRight
                      className="text-muted size-3.5 shrink-0"
                      aria-hidden
                    />
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
