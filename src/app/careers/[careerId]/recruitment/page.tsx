import { Plus, Radar } from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { RecruitmentTargetForm } from '@/features/recruitment/recruitment-target-form';
import { TargetActions } from '@/features/recruitment/target-actions';
import type { Priority, ScoutingStatus } from '@/domain/model/enums';
import { PRIORITIES, SCOUTING_STATUSES } from '@/domain/model/enums';
import { formatDateOnly } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { getCareerContext } from '@/server/queries/career-queries';
import { listAllCareerPlayers } from '@/server/queries/squad-queries';
import { listRecruitmentTargets } from '@/server/queries/transfer-queries';

export const metadata: Metadata = { title: 'Scouting' };

export default async function RecruitmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{
    season?: string | string[];
    priority?: string | string[];
    status?: string | string[];
  }>;
}) {
  const [{ careerId }, query] = await Promise.all([params, searchParams]);
  const selectedSeason = typeof query.season === 'string' ? query.season : null;
  const priority =
    typeof query.priority === 'string' &&
    PRIORITIES.includes(query.priority as Priority)
      ? (query.priority as Priority)
      : null;
  const status =
    typeof query.status === 'string' &&
    SCOUTING_STATUSES.includes(query.status as ScoutingStatus)
      ? (query.status as ScoutingStatus)
      : null;
  const [context, targets, allPlayers] = await Promise.all([
    getCareerContext(careerId, selectedSeason),
    listRecruitmentTargets(careerId),
    listAllCareerPlayers(careerId),
  ]);
  const targetPlayerIds = new Set(targets.map((row) => row.target.playerId));
  const availableExistingPlayers = allPlayers.filter(
    (player) => !targetPlayerIds.has(player.id),
  );
  const filtered = targets.filter(
    (row) =>
      (!priority || row.target.priority === priority) &&
      (!status || row.target.scoutingStatus === status),
  );
  const currency = context.career.currencyCode;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Recruitment board'}
        title="Scouting"
        description="Build the shortlist, preserve observations, and carry the same player record through a signing."
      />

      <details
        open={targets.length === 0}
        className="group border-border bg-surface rounded-xl border"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between p-5">
          <div>
            <p className="text-sm font-semibold">Add recruitment target</p>
            <p className="text-subtle mt-1 text-xs">
              Create a new identity or reuse an existing player record.
            </p>
          </div>
          <span className="border-border bg-surface-raised grid size-8 place-items-center rounded-lg border">
            <Plus className="text-muted size-4 transition-transform duration-150 group-open:rotate-45" />
          </span>
        </summary>
        <div className="border-border border-t p-5">
          <RecruitmentTargetForm
            careerId={careerId}
            seasonId={context.selectedSeason.id}
            seasons={context.seasons.map((season) => ({
              id: season.id,
              label: season.label,
            }))}
            players={availableExistingPlayers}
          />
        </div>
      </details>

      {targets.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="The recruitment board is empty"
          description="Add a target with an in-game observation date and OVR. Club, estimates, contract details, and position-specific ratings can remain unknown."
        />
      ) : (
        <>
          <form className="border-border bg-surface grid gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <input
              type="hidden"
              name="season"
              value={context.selectedSeason.id}
            />
            <Select
              name="priority"
              defaultValue={priority ?? ''}
              aria-label="Filter target priority"
            >
              <option value="">All priorities</option>
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {value[0] + value.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
            <Select
              name="status"
              defaultValue={status ?? ''}
              aria-label="Filter scouting status"
            >
              <option value="">All statuses</option>
              {SCOUTING_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value.replace('_', ' ').toLowerCase()}
                </option>
              ))}
            </Select>
            <button
              type="submit"
              className="pressable border-border-strong bg-surface-raised h-10 rounded-lg border px-4 text-sm font-semibold"
            >
              Apply filters
            </button>
          </form>

          <p className="text-subtle text-xs">
            {filtered.length} of {targets.length} targets
          </p>

          <div className="grid gap-4 xl:grid-cols-2">
            {filtered.map((row) => (
              <Card key={row.target.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-semibold">
                        {row.player.name}
                      </h2>
                      <Badge
                        tone={
                          row.target.priority === 'HIGH' ? 'warning' : 'neutral'
                        }
                      >
                        {row.target.priority}
                      </Badge>
                      <Badge
                        tone={
                          row.target.scoutingStatus === 'SIGNED'
                            ? 'positive'
                            : row.target.scoutingStatus === 'NEGOTIATING'
                              ? 'cyan'
                              : 'neutral'
                        }
                      >
                        {row.target.scoutingStatus}
                      </Badge>
                    </div>
                    <p className="text-muted mt-1 text-xs">
                      {row.positions
                        .map((position) => position.positionCode)
                        .join(' · ') || 'Position unknown'}
                      {row.currentClubName ? ' · ' + row.currentClubName : ''}
                    </p>
                  </div>
                  <span className="tabular border-cyan/25 bg-cyan/10 text-cyan grid size-12 shrink-0 place-items-center rounded-xl border text-lg font-semibold">
                    {row.latestSnapshot?.overall ?? '—'}
                  </span>
                </div>

                <div className="border-border bg-surface-soft mt-5 grid grid-cols-3 gap-3 rounded-lg border p-3">
                  <div>
                    <p className="text-subtle text-[10px]">Estimate</p>
                    <p className="tabular mt-1 text-xs font-semibold">
                      {row.target.estimatedFeeLow === null
                        ? 'Unknown'
                        : formatMoney(row.target.estimatedFeeLow, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-subtle text-[10px]">Wage</p>
                    <p className="tabular mt-1 text-xs font-semibold">
                      {formatMoney(row.target.estimatedWeeklyWage, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-subtle text-[10px]">Contract</p>
                    <p className="mt-1 text-xs font-semibold">
                      {row.target.contractExpiresOn
                        ? formatDateOnly(row.target.contractExpiresOn)
                        : 'Unknown'}
                    </p>
                  </div>
                </div>

                {row.target.notes ? (
                  <p className="text-muted mt-4 line-clamp-2 text-xs leading-5">
                    {row.target.notes}
                  </p>
                ) : null}

                <div className="border-border mt-5 border-t pt-4">
                  <TargetActions
                    careerId={careerId}
                    seasonId={context.selectedSeason.id}
                    target={row.target}
                    currentClubName={row.currentClubName}
                    seasons={context.seasons.map((season) => ({
                      id: season.id,
                      label: season.label,
                    }))}
                  />
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
