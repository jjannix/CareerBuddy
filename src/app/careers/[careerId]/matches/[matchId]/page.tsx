import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  MapPin,
  Pencil,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { DeleteMatchButton } from '@/features/matches/delete-match-button';
import { MatchForm } from '@/features/matches/match-form';
import { formatDateOnly } from '@/lib/dates';
import { getCareerContext } from '@/server/queries/career-queries';
import {
  getMatchDetail,
  getMatchEntryOptions,
} from '@/server/queries/match-queries';
import { listLineupOptions } from '@/server/queries/squad-queries';

export const metadata: Metadata = { title: 'Match detail' };

export default async function MatchDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string; matchId: string }>;
  searchParams: Promise<{
    season?: string | string[];
    edit?: string | string[];
  }>;
}) {
  const [{ careerId, matchId }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const requestedSeason =
    typeof query.season === 'string' ? query.season : null;
  const editing = query.edit === '1';
  const [context, detail] = await Promise.all([
    getCareerContext(careerId, requestedSeason),
    getMatchDetail(careerId, matchId),
  ]);
  const seasonQuery = `season=${context.selectedSeason.id}`;

  if (editing) {
    const [activePlayers, options] = await Promise.all([
      listLineupOptions(careerId),
      getMatchEntryOptions(careerId),
    ]);
    const existingPlayerIds = new Set(activePlayers.map((player) => player.id));
    const historicalPlayers = detail.appearances
      .filter((appearance) => !existingPlayerIds.has(appearance.playerId))
      .map((appearance) => ({
        id: appearance.playerId,
        name: appearance.playerName,
        position: appearance.positionCode,
        overall: null,
        rosterStatus: 'HISTORICAL',
        squadRole: 'HISTORICAL' as const,
      }));

    return (
      <div className="space-y-6">
        <ButtonLink
          href={`/careers/${careerId}/matches/${matchId}?${seasonQuery}`}
          variant="ghost"
          size="sm"
          className="-ml-3"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Cancel correction
        </ButtonLink>
        <PageHeader
          eyebrow="Correction"
          title={`vs ${detail.match.opponentName}`}
          description="Saving replaces the match’s appearance rows inside the same transaction."
        />
        <MatchForm
          careerId={careerId}
          seasonId={detail.match.seasonId}
          players={[...activePlayers, ...historicalPlayers]}
          previous={null}
          options={options}
          existing={{
            matchId,
            playedOn: detail.match.playedOn,
            opponentName: detail.match.opponentName,
            competitionName: detail.match.competitionName,
            competitionType: detail.match.competitionType,
            venue: detail.match.venue,
            goalsFor: detail.match.goalsFor,
            goalsAgainst: detail.match.goalsAgainst,
            formationLabel: detail.match.formationLabel,
            possession: detail.match.possession,
            shots: detail.match.shots,
            chances: detail.match.chances,
            expectedGoals: detail.match.expectedGoals,
            notes: detail.match.notes,
            appearances: detail.appearances.map((appearance) => ({
              playerId: appearance.playerId,
              started: appearance.started,
              minutes: appearance.minutes,
              positionCode: appearance.positionCode,
              rating: appearance.rating,
              goals: appearance.goals,
              assists: appearance.assists,
              yellowCards: appearance.yellowCards,
              redCards: appearance.redCards,
              cleanSheet: appearance.cleanSheet,
              injuryNote: appearance.injuryNote ?? '',
            })),
          }}
        />
      </div>
    );
  }

  const contributors = detail.appearances.filter(
    (appearance) => appearance.goals > 0 || appearance.assists > 0,
  );

  return (
    <div className="space-y-7">
      <ButtonLink
        href={`/careers/${careerId}/matches?${seasonQuery}`}
        variant="ghost"
        size="sm"
        className="-ml-3"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Matches
      </ButtonLink>

      <PageHeader
        eyebrow={detail.match.competitionName}
        title={`${detail.match.goalsFor}–${detail.match.goalsAgainst} vs ${detail.match.opponentName}`}
        description={`${formatDateOnly(detail.match.playedOn)} · ${detail.match.venue.toLowerCase()} · ${detail.match.formationLabel}`}
        actions={
          <>
            <ButtonLink
              href={`/careers/${careerId}/matches/${matchId}?${seasonQuery}&edit=1`}
              variant="secondary"
              size="sm"
            >
              <Pencil className="size-3.5" aria-hidden />
              Correct
            </ButtonLink>
            <DeleteMatchButton
              careerId={careerId}
              matchId={matchId}
              seasonId={context.selectedSeason.id}
            />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader>
            <h2 className="text-sm font-semibold">Appearances</h2>
            <p className="text-subtle mt-1 text-xs">
              {detail.appearances.filter((row) => row.started).length} starters
              · {detail.appearances.filter((row) => !row.started).length}{' '}
              recorded substitutes
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Role</th>
                  <th>Min</th>
                  <th>Rating</th>
                  <th>G+A</th>
                </tr>
              </thead>
              <tbody>
                {detail.appearances.map((appearance) => (
                  <tr key={appearance.id}>
                    <td>
                      <p className="text-sm font-semibold">
                        {appearance.playerName}
                      </p>
                      <p className="text-subtle mt-0.5 font-mono text-[11px]">
                        {appearance.positionCode ?? 'Position unknown'}
                      </p>
                    </td>
                    <td>
                      <Badge tone={appearance.started ? 'positive' : 'neutral'}>
                        {appearance.started ? 'Starter' : 'Sub'}
                      </Badge>
                    </td>
                    <td className="tabular text-muted text-sm">
                      {appearance.minutes ?? '—'}
                    </td>
                    <td className="tabular text-muted text-sm">
                      {appearance.rating?.toFixed(1) ?? '—'}
                    </td>
                    <td className="tabular text-sm font-semibold">
                      {appearance.goals}+{appearance.assists}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <BarChart3 className="text-muted size-4" aria-hidden />
                Team metrics
              </h2>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {[
                ['Possession', detail.match.possession, '%'],
                ['Shots', detail.match.shots, ''],
                ['Chances', detail.match.chances, ''],
                ['xG', detail.match.expectedGoals, ''],
              ].map(([label, value, suffix]) => (
                <div
                  key={String(label)}
                  className="border-border bg-surface-soft rounded-lg border p-3"
                >
                  <p className="text-subtle text-[11px]">{label}</p>
                  <p className="tabular mt-1 text-lg font-semibold">
                    {value === null ? '—' : `${value}${suffix}`}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">Contributors</h2>
            </CardHeader>
            <CardContent>
              {contributors.length ? (
                <div className="space-y-2">
                  {contributors.map((appearance) => (
                    <div
                      key={appearance.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-muted">
                        {appearance.playerName}
                      </span>
                      <span className="tabular font-semibold">
                        {appearance.goals}G · {appearance.assists}A
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted text-sm">
                  Goals or assists were not attributed.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <div className="border-border bg-surface rounded-lg border p-3">
              <CalendarDays className="text-subtle size-4" aria-hidden />
              <p className="text-muted mt-2 text-xs">
                {formatDateOnly(detail.match.playedOn)}
              </p>
            </div>
            <div className="border-border bg-surface rounded-lg border p-3">
              <MapPin className="text-subtle size-4" aria-hidden />
              <p className="text-muted mt-2 text-xs">{detail.match.venue}</p>
            </div>
          </div>
        </div>
      </div>

      {detail.match.notes ? (
        <Card className="p-5">
          <p className="text-subtle text-[11px] font-semibold tracking-wide uppercase">
            Notes
          </p>
          <p className="text-muted mt-2 text-sm leading-6 whitespace-pre-wrap">
            {detail.match.notes}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
