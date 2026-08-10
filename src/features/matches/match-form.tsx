'use client';

import { ChevronDown, LoaderCircle, Save, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DateOnlyInput } from '@/components/ui/date-only-input';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { POSITION_CODES } from '@/domain/model/enums';
import { formatDateInput } from '@/lib/dates';
import { createMatchSchema, type CreateMatchInput } from '@/lib/validation';
import { createMatchAction, updateMatchAction } from './actions';
import {
  flattenLineupGroups,
  groupLineupPlayers,
  type LineupPlayerOption,
} from './lineup-groups';

type TeamInput = Omit<CreateMatchInput, 'appearances'>;

interface AppearanceDraft {
  playerId: string;
  started: boolean;
  used: boolean;
  minutes: number | null;
  positionCode: string | null;
  rating: number | null;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheet: boolean;
  injuryNote: string;
}

interface ExistingMatch {
  matchId: string;
  playedOn: string;
  opponentName: string;
  competitionName: string;
  competitionType: CreateMatchInput['competitionType'];
  venue: CreateMatchInput['venue'];
  goalsFor: number;
  goalsAgainst: number;
  formationLabel: string;
  possession: number | null;
  shots: number | null;
  chances: number | null;
  expectedGoals: number | null;
  notes: string | null;
  appearances: Array<Omit<AppearanceDraft, 'used'>>;
}

function optionalNumber(value: unknown) {
  return value === '' || value == null ? null : Number(value);
}

function defaultDraft(
  player: LineupPlayerOption,
  starterIds: Set<string>,
  existing?: ExistingMatch,
): AppearanceDraft {
  const appearance = existing?.appearances.find(
    (item) => item.playerId === player.id,
  );
  if (appearance) {
    return { ...appearance, used: true };
  }
  return {
    playerId: player.id,
    started: starterIds.has(player.id),
    used: false,
    minutes: null,
    positionCode: player.position,
    rating: null,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    cleanSheet: false,
    injuryNote: '',
  };
}

function hasAppearanceData(row: AppearanceDraft) {
  return (
    row.started ||
    row.used ||
    row.goals > 0 ||
    row.assists > 0 ||
    row.minutes !== null ||
    row.rating !== null ||
    row.yellowCards > 0 ||
    row.redCards > 0 ||
    row.cleanSheet ||
    row.injuryNote.trim().length > 0
  );
}

function hasDetailedAppearanceData(row: Omit<AppearanceDraft, 'used'>) {
  return (
    row.minutes !== null ||
    row.rating !== null ||
    row.yellowCards > 0 ||
    row.redCards > 0 ||
    row.cleanSheet ||
    row.injuryNote.trim().length > 0
  );
}

export function MatchForm({
  careerId,
  seasonId,
  players,
  previous,
  options,
  existing,
}: {
  careerId: string;
  seasonId: string;
  players: LineupPlayerOption[];
  previous: {
    formationLabel: string;
    competitionName: string;
    starterIds: string[];
  } | null;
  options: {
    clubs: Array<{ id: string; name: string }>;
    competitions: Array<{
      id: string;
      name: string;
      type: CreateMatchInput['competitionType'];
    }>;
    formations: Array<{ id: string; label: string }>;
  };
  existing?: ExistingMatch;
}) {
  const router = useRouter();
  const starterIds = useMemo(
    () => new Set(previous?.starterIds ?? []),
    [previous],
  );
  const [rows, setRows] = useState<Record<string, AppearanceDraft>>(() =>
    Object.fromEntries(
      players.map((player) => [
        player.id,
        defaultDraft(player, starterIds, existing),
      ]),
    ),
  );
  const [detailed, setDetailed] = useState(
    Boolean(
      existing &&
      (existing.possession !== null ||
        existing.shots !== null ||
        existing.chances !== null ||
        existing.expectedGoals !== null ||
        existing.appearances.some(hasDetailedAppearanceData)),
    ),
  );
  const [showContributors, setShowContributors] = useState(
    Boolean(
      existing?.appearances.some(
        (appearance) =>
          appearance.goals > 0 ||
          appearance.assists > 0 ||
          hasDetailedAppearanceData(appearance),
      ),
    ),
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const lineupGroups = useMemo(() => groupLineupPlayers(players), [players]);
  const orderedPlayers = useMemo(
    () => flattenLineupGroups(lineupGroups),
    [lineupGroups],
  );

  const form = useForm<TeamInput>({
    defaultValues: {
      careerId,
      seasonId,
      playedOn: formatDateInput(existing?.playedOn),
      opponentName: existing?.opponentName ?? '',
      competitionName:
        existing?.competitionName ?? previous?.competitionName ?? '',
      competitionType: existing?.competitionType ?? 'LEAGUE',
      venue: existing?.venue ?? 'HOME',
      goalsFor: existing?.goalsFor ?? 0,
      goalsAgainst: existing?.goalsAgainst ?? 0,
      formationLabel:
        existing?.formationLabel ?? previous?.formationLabel ?? '4-2-3-1',
      possession: existing?.possession ?? null,
      shots: existing?.shots ?? null,
      chances: existing?.chances ?? null,
      expectedGoals: existing?.expectedGoals ?? null,
      notes: existing?.notes ?? '',
      entrySource: 'MANUAL',
    },
  });

  function patchRow(playerId: string, patch: Partial<AppearanceDraft>) {
    setRows((current) => ({
      ...current,
      [playerId]: { ...current[playerId], ...patch },
    }));
  }

  const starters = Object.values(rows).filter((row) => row.started).length;
  const involvedPlayers = orderedPlayers.filter((player) =>
    hasAppearanceData(rows[player.id]),
  );

  const submit = form.handleSubmit(async (teamValues) => {
    setServerError(null);
    const appearances = Object.values(rows)
      .filter(hasAppearanceData)
      .map((row) => ({
        playerId: row.playerId,
        started: row.started,
        minutes: row.minutes,
        positionCode: row.positionCode,
        rating: row.rating,
        goals: row.goals,
        assists: row.assists,
        yellowCards: row.yellowCards,
        redCards: row.redCards,
        cleanSheet: row.cleanSheet,
        injuryNote: row.injuryNote || null,
      }));

    const parsed = createMatchSchema.safeParse({
      ...teamValues,
      appearances,
    });
    if (!parsed.success) {
      const lineupIssue = parsed.error.issues.find(
        (issue) => issue.path[0] === 'appearances',
      );
      setServerError(
        lineupIssue?.message ??
          parsed.error.issues[0]?.message ??
          'Review the match entry.',
      );
      return;
    }

    const result = existing
      ? await updateMatchAction({
          ...parsed.data,
          matchId: existing.matchId,
        })
      : await createMatchAction(parsed.data);
    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }

    router.push(
      `/careers/${careerId}/matches/${result.data.matchId}?season=${seasonId}`,
    );
    router.refresh();
  });

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormError message={serverError} />

      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-positive text-xs font-semibold tracking-[0.12em] uppercase">
              Match
            </p>
            <h2 className="mt-1 text-lg font-semibold">Result details</h2>
          </div>
          <Badge tone={starters === 11 ? 'positive' : 'warning'}>
            {starters}/11 starters
          </Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="In-game date"
            htmlFor="playedOn"
            hint="DD.MM.YYYY"
            required
          >
            <DateOnlyInput
              id="playedOn"
              {...form.register('playedOn', { required: true })}
            />
          </Field>
          <Field label="Opponent" htmlFor="opponentName" required>
            <Input
              id="opponentName"
              list="opponent-options"
              autoComplete="off"
              {...form.register('opponentName', { required: true })}
            />
            <datalist id="opponent-options">
              {options.clubs.map((club) => (
                <option key={club.id} value={club.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Competition" htmlFor="competitionName" required>
            <Input
              id="competitionName"
              list="competition-options"
              autoComplete="off"
              {...form.register('competitionName', { required: true })}
            />
            <datalist id="competition-options">
              {options.competitions.map((competition) => (
                <option key={competition.id} value={competition.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Competition type" htmlFor="competitionType">
            <Select id="competitionType" {...form.register('competitionType')}>
              <option value="LEAGUE">League</option>
              <option value="DOMESTIC_CUP">Domestic cup</option>
              <option value="CONTINENTAL">Continental</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
          <Field label="Venue" htmlFor="venue" required>
            <Select id="venue" {...form.register('venue')}>
              <option value="HOME">Home</option>
              <option value="AWAY">Away</option>
              <option value="NEUTRAL">Neutral</option>
            </Select>
          </Field>
          <Field label="Goals for" htmlFor="goalsFor" required>
            <Input
              id="goalsFor"
              type="number"
              min={0}
              {...form.register('goalsFor', { valueAsNumber: true })}
            />
          </Field>
          <Field label="Goals against" htmlFor="goalsAgainst" required>
            <Input
              id="goalsAgainst"
              type="number"
              min={0}
              {...form.register('goalsAgainst', { valueAsNumber: true })}
            />
          </Field>
          <Field label="Formation" htmlFor="formationLabel" required>
            <Input
              id="formationLabel"
              list="formation-options"
              autoComplete="off"
              {...form.register('formationLabel', { required: true })}
            />
            <datalist id="formation-options">
              {options.formations.map((formation) => (
                <option key={formation.id} value={formation.label} />
              ))}
            </datalist>
          </Field>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-border flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Users className="text-muted size-4" aria-hidden />
              Select the lineup
            </p>
            <p className="text-subtle mt-1 text-xs">
              {previous && !existing
                ? 'The previous XI is prefilled. Adjust only what changed.'
                : 'Choose exactly eleven starters and any substitutes who played.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowContributors((value) => !value)}
              aria-expanded={showContributors}
            >
              {showContributors ? 'Hide contributors' : 'Goals & assists'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                const nextDetailed = !detailed;
                setDetailed(nextDetailed);
                if (nextDetailed) setShowContributors(true);
              }}
              aria-expanded={detailed}
            >
              {detailed ? 'Hide detail' : 'Detailed entry'}
              <ChevronDown
                className={
                  detailed
                    ? 'size-3.5 rotate-180 transition-transform duration-150'
                    : 'size-3.5 transition-transform duration-150'
                }
                aria-hidden
              />
            </Button>
          </div>
        </div>

        <div className="space-y-4 p-3 sm:p-4">
          {lineupGroups.map((roleGroup) => {
            const selectedCount = roleGroup.positionGroups
              .flatMap((positionGroup) => positionGroup.players)
              .filter((player) => hasAppearanceData(rows[player.id])).length;

            return (
              <section
                key={roleGroup.id}
                aria-labelledby={'lineup-role-' + roleGroup.id}
                className="border-border bg-surface overflow-hidden rounded-lg border"
              >
                <div className="border-border bg-surface-soft flex items-center justify-between gap-3 border-b px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="bg-positive h-4 w-0.5" aria-hidden />
                    <h3
                      id={'lineup-role-' + roleGroup.id}
                      className="text-sm font-semibold"
                    >
                      {roleGroup.label}
                    </h3>
                  </div>
                  <p className="text-subtle text-xs">
                    <span className="text-foreground font-medium tabular-nums">
                      {selectedCount}
                    </span>{' '}
                    selected · {roleGroup.playerCount} players
                  </p>
                </div>

                <div className="divide-border divide-y">
                  {roleGroup.positionGroups.map((positionGroup) => (
                    <section
                      key={positionGroup.id}
                      aria-labelledby={
                        'lineup-role-' +
                        roleGroup.id +
                        '-position-' +
                        positionGroup.id
                      }
                      className="grid lg:grid-cols-[9rem_minmax(0,1fr)]"
                    >
                      <div className="bg-background/35 flex items-center justify-between gap-3 px-4 py-2.5 lg:block lg:border-r lg:py-3">
                        <h4
                          id={
                            'lineup-role-' +
                            roleGroup.id +
                            '-position-' +
                            positionGroup.id
                          }
                          className="text-subtle text-[11px] font-semibold tracking-[0.08em] uppercase"
                        >
                          {positionGroup.label}
                        </h4>
                        <span className="text-muted font-mono text-[10px] lg:mt-1 lg:block">
                          {positionGroup.players.length}{' '}
                          {positionGroup.players.length === 1
                            ? 'player'
                            : 'players'}
                        </span>
                      </div>

                      <div className="bg-surface grid gap-2 p-2 sm:grid-cols-2 xl:grid-cols-3">
                        {positionGroup.players.map((player) => {
                          const row = rows[player.id];
                          const isSubstitute = row.used && !row.started;
                          return (
                            <div
                              key={player.id}
                              className="border-border bg-surface-soft flex min-w-0 items-center justify-between gap-3 rounded-md border p-2.5"
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold">
                                  {player.name}
                                </span>
                                <span className="text-subtle font-mono text-[11px]">
                                  {player.position ?? '—'} · OVR{' '}
                                  {player.overall ?? '—'}
                                </span>
                              </span>
                              <span className="flex shrink-0 gap-1.5">
                                <Button
                                  type="button"
                                  variant={
                                    row.started ? 'primary' : 'secondary'
                                  }
                                  size="sm"
                                  className="min-w-10 px-2"
                                  aria-label={
                                    'Mark ' + player.name + ' as a starter'
                                  }
                                  aria-pressed={row.started}
                                  onClick={() => {
                                    const nextStarted = !row.started;
                                    patchRow(player.id, {
                                      started: nextStarted,
                                      used: nextStarted,
                                    });
                                  }}
                                >
                                  XI
                                </Button>
                                <Button
                                  type="button"
                                  variant={
                                    isSubstitute ? 'primary' : 'secondary'
                                  }
                                  size="sm"
                                  className="min-w-10 px-2"
                                  aria-label={
                                    'Mark ' +
                                    player.name +
                                    ' as a used substitute'
                                  }
                                  aria-pressed={isSubstitute}
                                  onClick={() =>
                                    patchRow(player.id, {
                                      started: false,
                                      used: !isSubstitute,
                                    })
                                  }
                                >
                                  Sub
                                </Button>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {showContributors ? (
          <div className="border-border border-t">
            <div className="border-border flex items-start justify-between gap-4 border-b px-5 py-4">
              <div>
                <p className="text-sm font-semibold">
                  Contributors
                  {detailed ? ' & appearance detail' : ''}
                </p>
                <p className="text-subtle mt-1 text-xs">
                  Only starters and selected substitutes appear here.
                </p>
              </div>
              <Badge tone="neutral">{involvedPlayers.length}</Badge>
            </div>

            {involvedPlayers.length === 0 ? (
              <p className="text-muted p-5 text-sm">
                Select a starter or used substitute first.
              </p>
            ) : (
              <div className="divide-border divide-y">
                {involvedPlayers.map((player) => {
                  const row = rows[player.id];
                  return (
                    <div key={player.id} className="p-3 sm:p-4">
                      <div className="grid items-end gap-3 sm:grid-cols-[minmax(180px,1fr)_80px_80px]">
                        <div className="min-w-0 pb-1">
                          <p className="truncate text-sm font-semibold">
                            {player.name}
                          </p>
                          <p className="text-subtle mt-0.5 text-xs">
                            {row.started ? 'Starter' : 'Substitute'}
                          </p>
                        </div>
                        <Field label="Goals" htmlFor={'goals-' + player.id}>
                          <Input
                            id={'goals-' + player.id}
                            type="number"
                            min={0}
                            value={row.goals}
                            onChange={(event) =>
                              patchRow(player.id, {
                                goals: Number(event.target.value),
                              })
                            }
                            className="h-9"
                          />
                        </Field>
                        <Field label="Assists" htmlFor={'assists-' + player.id}>
                          <Input
                            id={'assists-' + player.id}
                            type="number"
                            min={0}
                            value={row.assists}
                            onChange={(event) =>
                              patchRow(player.id, {
                                assists: Number(event.target.value),
                              })
                            }
                            className="h-9"
                          />
                        </Field>
                      </div>

                      {detailed ? (
                        <div className="border-border bg-surface-soft mt-3 grid gap-3 rounded-lg border p-3 sm:grid-cols-3 lg:grid-cols-6">
                          <Field
                            label="Minutes"
                            htmlFor={'minutes-' + player.id}
                          >
                            <Input
                              id={'minutes-' + player.id}
                              type="number"
                              min={0}
                              max={240}
                              value={row.minutes ?? ''}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  minutes: optionalNumber(event.target.value),
                                })
                              }
                              className="h-9"
                            />
                          </Field>
                          <Field
                            label="Position"
                            htmlFor={'position-' + player.id}
                          >
                            <Select
                              id={'position-' + player.id}
                              value={row.positionCode ?? ''}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  positionCode: event.target.value || null,
                                })
                              }
                              className="h-9"
                            >
                              <option value="">Unknown</option>
                              {POSITION_CODES.map((position) => (
                                <option key={position} value={position}>
                                  {position}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Rating" htmlFor={'rating-' + player.id}>
                            <Input
                              id={'rating-' + player.id}
                              type="number"
                              min={0}
                              max={10}
                              step="0.1"
                              value={row.rating ?? ''}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  rating: optionalNumber(event.target.value),
                                })
                              }
                              className="h-9"
                            />
                          </Field>
                          <Field label="Yellow" htmlFor={'yellow-' + player.id}>
                            <Input
                              id={'yellow-' + player.id}
                              type="number"
                              min={0}
                              value={row.yellowCards}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  yellowCards: Number(event.target.value),
                                })
                              }
                              className="h-9"
                            />
                          </Field>
                          <Field label="Red" htmlFor={'red-' + player.id}>
                            <Input
                              id={'red-' + player.id}
                              type="number"
                              min={0}
                              value={row.redCards}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  redCards: Number(event.target.value),
                                })
                              }
                              className="h-9"
                            />
                          </Field>
                          <label className="text-muted flex items-center gap-2 pt-5 text-xs">
                            <input
                              type="checkbox"
                              checked={row.cleanSheet}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  cleanSheet: event.target.checked,
                                })
                              }
                              className="size-4 accent-[#61d095]"
                            />
                            Clean sheet
                          </label>
                          <Field
                            label="Injury note"
                            htmlFor={'injury-' + player.id}
                            className="sm:col-span-3 lg:col-span-6"
                          >
                            <Input
                              id={'injury-' + player.id}
                              value={row.injuryNote}
                              onChange={(event) =>
                                patchRow(player.id, {
                                  injuryNote: event.target.value,
                                })
                              }
                              className="h-9"
                            />
                          </Field>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </Card>

      {detailed ? (
        <Card className="p-5 sm:p-6">
          <p className="mb-4 text-sm font-semibold">Team metrics</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Possession %" htmlFor="possession" hint="Optional">
              <Input
                id="possession"
                type="number"
                min={0}
                max={100}
                step="0.1"
                {...form.register('possession', {
                  setValueAs: optionalNumber,
                })}
              />
            </Field>
            <Field label="Shots" htmlFor="shots" hint="Optional">
              <Input
                id="shots"
                type="number"
                min={0}
                {...form.register('shots', { setValueAs: optionalNumber })}
              />
            </Field>
            <Field label="Chances" htmlFor="chances" hint="Optional">
              <Input
                id="chances"
                type="number"
                min={0}
                {...form.register('chances', {
                  setValueAs: optionalNumber,
                })}
              />
            </Field>
            <Field label="xG" htmlFor="expectedGoals" hint="Optional">
              <Input
                id="expectedGoals"
                type="number"
                min={0}
                step="0.01"
                {...form.register('expectedGoals', {
                  setValueAs: optionalNumber,
                })}
              />
            </Field>
          </div>
          <Field label="Notes" htmlFor="matchNotes" className="mt-4">
            <Textarea id="matchNotes" {...form.register('notes')} />
          </Field>
        </Card>
      ) : null}

      <div className="border-border bg-background/90 sticky bottom-20 flex items-center justify-between gap-3 rounded-xl border p-3 backdrop-blur md:bottom-4">
        <p className="text-muted text-xs">
          {starters === 11
            ? 'Starting XI complete'
            : `Select ${Math.abs(11 - starters)} ${starters < 11 ? 'more' : 'fewer'} starter${Math.abs(11 - starters) === 1 ? '' : 's'}`}
        </p>
        <Button
          type="submit"
          disabled={form.formState.isSubmitting || players.length < 11}
        >
          {form.formState.isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {existing ? 'Save correction' : 'Record match'}
        </Button>
      </div>
    </form>
  );
}
