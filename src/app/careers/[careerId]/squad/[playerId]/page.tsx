import { ArrowLeft, CalendarPlus, Pencil, TrendingUp } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DevelopmentLineChart } from '@/components/charts/development-line-chart';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { calculateSnapshotDeltas } from '@/domain/analytics';
import {
  ATTRIBUTE_LABELS,
  attributeKeysForPosition,
} from '@/domain/model/attributes';
import { formatDateOnly } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { SnapshotForm } from '@/features/squad/snapshot-form';
import { DeleteSnapshotButton } from '@/features/squad/delete-snapshot-button';
import { getCareerContext } from '@/server/queries/career-queries';
import { getPlayerDetail } from '@/server/queries/squad-queries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ careerId: string; playerId: string }>;
}): Promise<Metadata> {
  const { careerId, playerId } = await params;
  const detail = await getPlayerDetail(careerId, playerId);
  return { title: detail.player.name };
}

export default async function PlayerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string; playerId: string }>;
  searchParams: Promise<{
    season?: string | string[];
    editSnapshot?: string | string[];
  }>;
}) {
  const [{ careerId, playerId }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const seasonId = typeof query.season === 'string' ? query.season : null;
  const editSnapshotId =
    typeof query.editSnapshot === 'string' ? query.editSnapshot : null;
  const [context, detail] = await Promise.all([
    getCareerContext(careerId, seasonId),
    getPlayerDetail(careerId, playerId),
  ]);

  const latest = detail.latestSnapshot;
  const previous =
    detail.snapshots.length >= 2
      ? detail.snapshots[detail.snapshots.length - 2]
      : null;
  const delta =
    latest && previous ? calculateSnapshotDeltas(previous, latest) : null;
  const editingSnapshot = editSnapshotId
    ? detail.snapshots.find((snapshot) => snapshot.id === editSnapshotId)
    : null;
  const primaryPosition = detail.positions[0]?.positionCode ?? null;
  const snapshotAttributes = attributeKeysForPosition(primaryPosition);
  const formDefaults = editingSnapshot ?? {
    recordedOn: '',
    overall: latest?.overall ?? 70,
    pace: latest?.pace ?? null,
    shooting: latest?.shooting ?? null,
    passing: latest?.passing ?? null,
    dribbling: latest?.dribbling ?? null,
    defending: latest?.defending ?? null,
    physical: latest?.physical ?? null,
    goalkeeperDiving: latest?.goalkeeperDiving ?? null,
    goalkeeperHandling: latest?.goalkeeperHandling ?? null,
    goalkeeperKicking: latest?.goalkeeperKicking ?? null,
    goalkeeperReflexes: latest?.goalkeeperReflexes ?? null,
    goalkeeperSpeed: latest?.goalkeeperSpeed ?? null,
    goalkeeperPositioning: latest?.goalkeeperPositioning ?? null,
    recordedAge: latest?.recordedAge ?? null,
    marketValue: latest?.marketValue ?? null,
  };
  const seasonQuery = `season=${context.selectedSeason.id}`;
  const activeTenure = detail.tenures.find((row) => row.tenure.leftOn === null);

  return (
    <div className="space-y-7">
      <ButtonLink
        href={`/careers/${careerId}/squad?${seasonQuery}`}
        variant="ghost"
        size="sm"
        className="-ml-3"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Squad
      </ButtonLink>

      <PageHeader
        eyebrow={
          detail.positions
            .map((position) => position.positionCode)
            .join(' · ') || 'Position unknown'
        }
        title={detail.player.name}
        description={[
          detail.player.nationality,
          activeTenure?.tenure.squadRole.replace('_', ' ').toLowerCase(),
          activeTenure?.clubName,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <ButtonLink
            href={`/careers/${careerId}/squad/${playerId}?${seasonQuery}#snapshot`}
          >
            <CalendarPlus className="size-4" aria-hidden />
            Record snapshot
          </ButtonLink>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">OVR development</h2>
              <p className="text-subtle mt-1 text-xs">
                {detail.snapshots.length} dated observations
              </p>
            </div>
            {latest ? (
              <div className="text-right">
                <p className="tabular text-2xl font-semibold">
                  {latest.overall}
                </p>
                <p className="text-subtle text-[11px]">
                  {delta
                    ? `${delta.overall >= 0 ? '+' : ''}${delta.overall} since prior`
                    : 'First observation'}
                </p>
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            <DevelopmentLineChart
              snapshots={detail.snapshots}
              currencyCode={context.career.currencyCode}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Latest attributes</h2>
            <p className="text-subtle mt-1 text-xs">
              {latest ? formatDateOnly(latest.recordedOn) : 'No observation'}
            </p>
          </CardHeader>
          <CardContent>
            {latest ? (
              <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                {snapshotAttributes.map((attribute) => (
                  <div
                    key={attribute}
                    className="border-border flex items-center justify-between border-b pb-2"
                  >
                    <span className="text-muted text-xs">
                      {ATTRIBUTE_LABELS[attribute]}
                    </span>
                    <span className="tabular text-sm font-semibold">
                      {latest[attribute] ?? '—'}
                      {delta?.attributes[attribute] !== null &&
                      delta?.attributes[attribute] !== undefined ? (
                        <span
                          className={
                            delta.attributes[attribute]! >= 0
                              ? 'text-positive ml-1 text-[10px]'
                              : 'text-danger ml-1 text-[10px]'
                          }
                        >
                          {delta.attributes[attribute]! >= 0 ? '+' : ''}
                          {delta.attributes[attribute]}
                        </span>
                      ) : null}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted text-sm">No snapshot recorded.</p>
            )}
            <div className="border-border bg-surface-soft mt-5 rounded-lg border p-3">
              <p className="text-subtle text-[11px]">Market value</p>
              <p className="tabular mt-1 text-lg font-semibold">
                {formatMoney(latest?.marketValue, context.career.currencyCode)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {detail.snapshots.some((snapshot) => snapshot.marketValue !== null) ? (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Value trend</h2>
            <p className="text-subtle mt-1 text-xs">
              Gaps mean the value was not observed
            </p>
          </CardHeader>
          <CardContent>
            <DevelopmentLineChart
              snapshots={detail.snapshots}
              metric="marketValue"
              currencyCode={context.career.currencyCode}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card id="snapshot" className="scroll-mt-20">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">
              {editingSnapshot ? 'Correct snapshot' : 'Record new snapshot'}
            </h2>
            <p className="text-subtle mt-1 text-xs">
              {editingSnapshot
                ? 'This changes the selected historical observation.'
                : 'Choose the date shown in your save. Ratings are prefilled from the latest observation.'}
            </p>
          </div>
          {editingSnapshot ? (
            <ButtonLink
              href={`/careers/${careerId}/squad/${playerId}?${seasonQuery}#snapshot`}
              variant="ghost"
              size="sm"
            >
              Cancel
            </ButtonLink>
          ) : null}
        </CardHeader>
        <CardContent>
          <SnapshotForm
            careerId={careerId}
            playerId={playerId}
            seasonId={context.selectedSeason.id}
            primaryPosition={primaryPosition}
            defaults={formDefaults}
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <h2 className="text-sm font-semibold">Snapshot history</h2>
          <p className="text-subtle mt-1 text-xs">
            In-game dates · stable order by date, creation time, then ID
          </p>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>OVR</th>
                <th>Age</th>
                <th>Value</th>
                <th>Source</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {[...detail.snapshots].reverse().map((snapshot) => (
                <tr key={snapshot.id}>
                  <td className="text-muted text-sm">
                    {formatDateOnly(snapshot.recordedOn)}
                  </td>
                  <td className="tabular font-semibold">{snapshot.overall}</td>
                  <td className="tabular text-muted text-sm">
                    {snapshot.recordedAge ?? '—'}
                  </td>
                  <td className="tabular text-muted text-sm">
                    {formatMoney(
                      snapshot.marketValue,
                      context.career.currencyCode,
                    )}
                  </td>
                  <td>
                    <Badge tone="neutral">{snapshot.entrySource}</Badge>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/careers/${careerId}/squad/${playerId}?${seasonQuery}&editSnapshot=${snapshot.id}#snapshot`}
                        className="text-cyan inline-flex items-center gap-1 text-xs font-semibold"
                      >
                        <Pencil className="size-3" aria-hidden />
                        Correct
                      </Link>
                      <DeleteSnapshotButton
                        careerId={careerId}
                        playerId={playerId}
                        snapshotId={snapshot.id}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {detail.snapshots.length < 2 ? (
        <div className="border-border bg-surface-soft text-muted flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
          <TrendingUp className="text-subtle size-4" aria-hidden />
          Development trends require at least two distinct dated snapshots.
        </div>
      ) : null}
    </div>
  );
}
