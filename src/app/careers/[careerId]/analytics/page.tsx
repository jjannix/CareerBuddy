import { BarChart3, Info } from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { comparePlayers } from '@/domain/analytics';
import {
  ATTRIBUTE_ABBREVIATIONS,
  attributeKeysForPosition,
} from '@/domain/model/attributes';
import {
  getAnalyticsData,
  getDevelopmentOverview,
} from '@/server/queries/analytics-queries';
import { getCareerContext } from '@/server/queries/career-queries';

export const metadata: Metadata = { title: 'Analysis' };

function metric(value: number | null, digits = 2) {
  return value === null ? '—' : value.toFixed(digits);
}

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{
    season?: string | string[];
    left?: string | string[];
    right?: string | string[];
  }>;
}) {
  const [{ careerId }, query] = await Promise.all([params, searchParams]);
  const seasonId = typeof query.season === 'string' ? query.season : null;
  const context = await getCareerContext(careerId, seasonId);
  const [data, development] = await Promise.all([
    getAnalyticsData(careerId, context.selectedSeason.id),
    getDevelopmentOverview(careerId, context.selectedSeason.id),
  ]);
  const leftId =
    typeof query.left === 'string' ? query.left : development.players[0]?.id;
  const rightId =
    typeof query.right === 'string'
      ? query.right
      : development.players.find((player) => player.id !== leftId)?.id;
  const leftPlayer = development.players.find((player) => player.id === leftId);
  const rightPlayer = development.players.find(
    (player) => player.id === rightId,
  );
  const comparison =
    leftPlayer && rightPlayer
      ? comparePlayers(
          leftPlayer,
          rightPlayer,
          development.snapshots,
          context.selectedSeason.id,
        )
      : null;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Recorded evidence'}
        title="Analysis"
        description="Descriptive football evidence with every sample size and missing value left visible."
      />

      <div className="border-cyan/25 bg-cyan/10 text-muted flex items-start gap-3 rounded-xl border p-4 text-sm leading-6">
        <Info className="text-cyan mt-0.5 size-4 shrink-0" aria-hidden />
        Quick-entry records can be incomplete. Per-90 metrics use only recorded
        minutes, while possession, shots, chances, ratings, and xG each expose
        their own sample size.
      </div>

      <section className="border-border bg-surface overflow-hidden rounded-lg border">
        <div className="border-border border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Season evidence</h2>
          <p className="text-subtle mt-1 text-xs">
            A compact read of the recorded sample, not a performance score.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Home PPG',
              value: metric(data.venue.home.ppg),
              sample: data.venue.home.games + ' matches',
            },
            {
              label: 'Away PPG',
              value: metric(data.venue.away.ppg),
              sample: data.venue.away.games + ' matches',
            },
            {
              label: 'Possession',
              value:
                data.recordedAverages.possession.value === null
                  ? '—'
                  : data.recordedAverages.possession.value.toFixed(1) + '%',
              sample: data.recordedAverages.possession.sampleSize + ' matches',
            },
            {
              label: 'xG',
              value: metric(data.recordedAverages.expectedGoals.value),
              sample:
                data.recordedAverages.expectedGoals.sampleSize + ' matches',
            },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`border-border p-4 ${
                index % 2 === 0 ? 'border-r' : ''
              } ${index < 2 ? 'border-b lg:border-b-0' : ''} ${
                index === 1 ? 'lg:border-r' : ''
              }`}
            >
              <p className="operation-label">{item.label}</p>
              <p className="tabular mt-2 text-xl font-semibold">{item.value}</p>
              <p className="text-subtle mt-1 text-[11px]">
                Sample · {item.sample}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Card className="overflow-hidden">
        <CardHeader>
          <h2 className="text-sm font-semibold">Formation performance</h2>
          <p className="text-subtle mt-1 text-xs">
            Results and sample sizes by recorded formation
          </p>
        </CardHeader>
        {data.formations.length ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Formation</th>
                  <th>Sample</th>
                  <th>W-D-L</th>
                  <th>GD</th>
                  <th>PPG</th>
                  <th>Notice</th>
                </tr>
              </thead>
              <tbody>
                {data.formations.map((formation) => (
                  <tr key={formation.formationId}>
                    <td className="font-mono text-sm font-semibold">
                      {formation.label}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {formation.games}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {formation.wins}-{formation.draws}-{formation.losses}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {formation.goalDifference >= 0 ? '+' : ''}
                      {formation.goalDifference}
                    </td>
                    <td className="tabular text-sm font-semibold">
                      {metric(formation.ppg)}
                    </td>
                    <td>
                      {formation.caution ? (
                        <Badge tone="warning">{formation.caution}</Badge>
                      ) : (
                        <span className="text-subtle text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardContent>
            <p className="text-muted text-sm">No formation samples yet.</p>
          </CardContent>
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <h2 className="text-sm font-semibold">Player season totals</h2>
          <p className="text-subtle mt-1 text-xs">
            Per-90 appears only when minutes were explicitly recorded
          </p>
        </CardHeader>
        {data.playerStats.length ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Apps</th>
                  <th>Starts</th>
                  <th>G</th>
                  <th>A</th>
                  <th>Minutes</th>
                  <th>G/90</th>
                  <th>A/90</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {data.playerStats.map((row) => (
                  <tr key={row.player.id}>
                    <td className="font-semibold">{row.player.name}</td>
                    <td className="tabular text-muted text-sm">
                      {row.appearances}
                    </td>
                    <td className="tabular text-muted text-sm">{row.starts}</td>
                    <td className="tabular text-sm font-semibold">
                      {row.goals}
                    </td>
                    <td className="tabular text-sm font-semibold">
                      {row.assists}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {row.recordedMinutes || '—'}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {metric(row.goalsPer90)}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {metric(row.assistsPer90)}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {row.averageRating === null
                        ? '—'
                        : row.averageRating.toFixed(2) +
                          ' (' +
                          row.ratingSampleSize +
                          ')'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardContent>
            <p className="text-muted text-sm">
              No player appearances are recorded.
            </p>
          </CardContent>
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <h2 className="text-sm font-semibold">
            Starting vs other recorded matches
          </h2>
          <p className="text-subtle mt-1 text-xs">
            Descriptive team results grouped by whether each player started
          </p>
        </CardHeader>
        {data.startingImpact.length ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Starts</th>
                  <th>Start PPG</th>
                  <th>Other</th>
                  <th>Other PPG</th>
                  <th>Difference</th>
                  <th>Notice</th>
                </tr>
              </thead>
              <tbody>
                {data.startingImpact.map((row) => (
                  <tr key={row.player.id}>
                    <td className="font-semibold">{row.player.name}</td>
                    <td className="tabular text-muted text-sm">
                      {row.started.games}
                    </td>
                    <td className="tabular text-sm">
                      {metric(row.started.ppg)}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {row.otherRecordedMatches.games}
                    </td>
                    <td className="tabular text-sm">
                      {metric(row.otherRecordedMatches.ppg)}
                    </td>
                    <td className="tabular text-sm font-semibold">
                      {row.ppgDifference === null
                        ? '—'
                        : (row.ppgDifference >= 0 ? '+' : '') +
                          row.ppgDifference.toFixed(2)}
                    </td>
                    <td>
                      {row.caution ? (
                        <Badge tone="warning">{row.caution}</Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardContent>
            <p className="text-muted text-sm">No starting samples yet.</p>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="text-muted size-4" aria-hidden />
            Player comparison
          </h2>
          <p className="text-subtle mt-1 text-xs">
            Latest selected-season snapshots; no composite winner score
          </p>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input
              type="hidden"
              name="season"
              value={context.selectedSeason.id}
            />
            <Select name="left" defaultValue={leftId} aria-label="Left player">
              {development.players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name} · {player.primaryPosition ?? '—'}
                </option>
              ))}
            </Select>
            <Select
              name="right"
              defaultValue={rightId}
              aria-label="Right player"
            >
              {development.players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name} · {player.primaryPosition ?? '—'}
                </option>
              ))}
            </Select>
            <button
              type="submit"
              className="pressable border-border-strong bg-surface-raised h-10 rounded-lg border px-4 text-sm font-semibold"
            >
              Compare
            </button>
          </form>

          {comparison ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[comparison.left, comparison.right].map((side) => (
                <div
                  key={side.player.id}
                  className="border-border bg-surface-soft rounded-lg border p-4"
                >
                  <p className="font-semibold">{side.player.name}</p>
                  <p className="text-subtle mt-1 text-xs">
                    Snapshot: {side.snapshot?.recordedOn ?? 'missing'}
                  </p>
                  <p className="tabular mt-4 text-3xl font-semibold">
                    {side.snapshot?.overall ?? '—'}
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {attributeKeysForPosition(side.player.primaryPosition).map(
                      (attribute) => (
                        <div key={attribute}>
                          <p className="text-subtle truncate text-[9px] uppercase">
                            {ATTRIBUTE_ABBREVIATIONS[attribute]}
                          </p>
                          <p className="tabular mt-0.5 text-xs font-semibold">
                            {side.snapshot?.[attribute] ?? '—'}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted mt-5 text-sm">
              Select two players with selected-season snapshots.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
