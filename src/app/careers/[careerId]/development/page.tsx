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

export const metadata: Metadata = { title: 'Development' };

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
  const playersWithSnapshots = data.players
    .map((player) => ({
      player,
      trend: calculateDevelopmentTrend(
        data.snapshots.filter((snapshot) => snapshot.playerId === player.id),
      ),
    }))
    .filter((row) => row.trend.snapshots.length > 0)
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
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label}
        title="Development"
        description="Observed change only. Velocity uses actual elapsed weeks; sparse attributes remain missing rather than becoming zero."
      />

      {playersWithSnapshots.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No development observations"
          description="Every squad player begins with one snapshot. Add a second dated snapshot from a player profile to unlock trends."
        />
      ) : (
        <>
          <Card className="border-positive/25 bg-positive-soft p-5 sm:p-6">
            <p className="text-positive text-[11px] font-semibold tracking-[0.13em] uppercase">
              Most improved · observed
            </p>
            {data.mostImproved ? (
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
            ) : (
              <p className="text-muted mt-3 text-sm">
                Two distinct dates are required before a player can appear here.
              </p>
            )}
          </Card>

          <div className="grid gap-3 lg:grid-cols-2">
            {playersWithSnapshots.map(({ player, trend }) => (
              <Link
                key={player.id}
                href={`/careers/${context.career.id}/squad/${player.id}${seasonQuery}`}
                className="pressable hover-border border-border bg-surface rounded-xl border p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-semibold">{player.name}</h2>
                    <p className="text-subtle mt-1 text-xs">
                      {trend.snapshots.length} snapshot
                      {trend.snapshots.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  {trend.sufficient ? (
                    <Badge
                      tone={trend.deltas.overall >= 0 ? 'positive' : 'danger'}
                      className="tabular"
                    >
                      {trend.deltas.overall >= 0 ? '+' : ''}
                      {trend.deltas.overall} OVR
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Insufficient data</Badge>
                  )}
                </div>
                {trend.sufficient ? (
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
                ) : (
                  <p className="text-muted mt-4 text-xs leading-5">
                    {trend.caution}
                  </p>
                )}
                <p className="text-cyan mt-4 flex items-center justify-end gap-1 text-xs font-semibold">
                  Player detail
                  <ArrowRight className="size-3" aria-hidden />
                </p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
