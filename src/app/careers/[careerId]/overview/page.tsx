import {
  ArrowRight,
  CalendarPlus,
  CircleDollarSign,
  Crosshair,
  FlaskConical,
  Goal,
  MapPin,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { formatDateOnly } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { getDashboardData } from '@/server/queries/analytics-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'The Desk' };

function recordLine(record: {
  games: number;
  wins: number;
  draws: number;
  losses: number;
}) {
  return (
    record.games +
    ' played · ' +
    record.wins +
    'W ' +
    record.draws +
    'D ' +
    record.losses +
    'L'
  );
}

function resultTone(goalsFor: number, goalsAgainst: number) {
  return goalsFor > goalsAgainst
    ? ('positive' as const)
    : goalsFor < goalsAgainst
      ? ('danger' as const)
      : ('warning' as const);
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
  const seasonQuery = '?season=' + context.selectedSeason.id;
  const careerRoot = '/careers/' + context.career.id;
  const latest = data.latestMatch;
  const actions = [
    {
      href: careerRoot + '/matches/new' + seasonQuery,
      title: 'Record a result',
      detail: 'Lineup, score and contributors',
      icon: CalendarPlus,
    },
    {
      href: careerRoot + '/squad' + seasonQuery,
      title: 'Review the squad',
      detail: 'Availability, roles and OVR',
      icon: Users,
    },
    {
      href: careerRoot + '/development' + seasonQuery,
      title: 'Update development',
      detail: 'Record a new player snapshot',
      icon: FlaskConical,
    },
    {
      href: careerRoot + '/recruitment' + seasonQuery,
      title: 'Open scouting',
      detail: 'Targets, priorities and estimates',
      icon: Search,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Club operations'}
        title="The Desk"
        description="Your current football picture, followed by the next useful actions."
        actions={
          <ButtonLink href={careerRoot + '/matches/new' + seasonQuery}>
            <CalendarPlus className="size-4" aria-hidden />
            Record result
          </ButtonLink>
        }
      />

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_360px]">
        <Card className="overflow-hidden">
          <div className="border-border flex items-center justify-between border-b px-5 py-4">
            <div>
              <p className="operation-label">Latest result</p>
              <p className="text-muted mt-1 text-xs">
                Most recent recorded match
              </p>
            </div>
            {latest ? (
              <Link
                href={careerRoot + '/matches/' + latest.id + seasonQuery}
                className="text-cyan flex items-center gap-1 text-xs font-semibold"
              >
                Match report
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>

          {latest ? (
            <>
              <div className="px-5 py-7 sm:px-8 sm:py-9">
                <div className="mb-7 flex flex-wrap items-center justify-center gap-2 text-center">
                  <Badge tone="neutral">
                    {formatDateOnly(latest.playedOn)}
                  </Badge>
                  <Badge tone="cyan">{latest.competitionName}</Badge>
                  <Badge tone="neutral">{latest.venue}</Badge>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
                  <div className="min-w-0 text-right">
                    <p className="text-subtle mb-1 font-mono text-[10px] tracking-[0.1em] uppercase">
                      Your club
                    </p>
                    <p className="truncate text-base font-semibold sm:text-xl">
                      {context.career.managedClubName}
                    </p>
                  </div>
                  <div className="border-border bg-background tabular rounded-md border px-4 py-3 text-3xl font-semibold tracking-[-0.08em] sm:px-6 sm:text-4xl">
                    {latest.goalsFor}
                    <span className="text-subtle px-2">:</span>
                    {latest.goalsAgainst}
                  </div>
                  <div className="min-w-0">
                    <p className="text-subtle mb-1 font-mono text-[10px] tracking-[0.1em] uppercase">
                      Opposition
                    </p>
                    <p className="truncate text-base font-semibold sm:text-xl">
                      {latest.opponentName}
                    </p>
                  </div>
                </div>
                <div className="mt-7 flex justify-center">
                  <Badge
                    tone={resultTone(latest.goalsFor, latest.goalsAgainst)}
                    className="px-3 py-1"
                  >
                    {latest.goalsFor > latest.goalsAgainst
                      ? 'Win'
                      : latest.goalsFor < latest.goalsAgainst
                        ? 'Loss'
                        : 'Draw'}
                    {' · '}
                    {latest.formationLabel}
                  </Badge>
                </div>
              </div>

              <div className="border-border grid grid-cols-2 border-t sm:grid-cols-4">
                {[
                  {
                    label: 'Season record',
                    value:
                      data.record.wins +
                      '-' +
                      data.record.draws +
                      '-' +
                      data.record.losses,
                  },
                  {
                    label: 'Points / game',
                    value:
                      data.record.ppg === null
                        ? '—'
                        : data.record.ppg.toFixed(2),
                  },
                  {
                    label: 'Goal difference',
                    value:
                      (data.record.goalDifference >= 0 ? '+' : '') +
                      data.record.goalDifference,
                  },
                  {
                    label: 'Recorded matches',
                    value: data.record.games,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="border-border border-r border-b px-4 py-3 last:border-r-0 sm:border-b-0"
                  >
                    <p className="operation-label">{item.label}</p>
                    <p className="tabular mt-2 text-lg font-semibold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="grid min-h-72 place-items-center px-6 py-10 text-center">
              <div>
                <span className="border-border bg-surface-soft text-subtle mx-auto grid size-11 place-items-center rounded-md border">
                  <Trophy className="size-5" aria-hidden />
                </span>
                <h2 className="mt-4 text-lg font-semibold">
                  No result on the desk yet
                </h2>
                <p className="text-muted mx-auto mt-2 max-w-md text-sm leading-6">
                  Record the first match to establish form, contributors and
                  season context.
                </p>
                <ButtonLink
                  href={careerRoot + '/matches/new' + seasonQuery}
                  className="mt-5"
                >
                  Record the first result
                </ButtonLink>
              </div>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-border border-b px-5 py-4">
            <p className="operation-label">Action queue</p>
            <h2 className="mt-1 text-base font-semibold">
              Continue the career
            </h2>
          </div>
          <div className="divide-border divide-y">
            {actions.map(({ href, title, detail, icon: Icon }, index) => (
              <Link
                key={href}
                href={href}
                className={
                  index === 0
                    ? 'pressable bg-positive-soft hover-row flex items-center gap-3 px-4 py-4'
                    : 'pressable hover-row flex items-center gap-3 px-4 py-4'
                }
              >
                <span
                  className={
                    index === 0
                      ? 'border-positive/35 bg-positive-soft text-positive grid size-9 shrink-0 place-items-center rounded-md border'
                      : 'border-border bg-surface-soft text-muted grid size-9 shrink-0 place-items-center rounded-md border'
                  }
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="text-subtle mt-0.5 block truncate text-xs">
                    {detail}
                  </span>
                </span>
                <ArrowRight
                  className="text-subtle ml-auto size-3.5 shrink-0"
                  aria-hidden
                />
              </Link>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <p className="operation-label">Season intelligence</p>
            <h2 className="mt-1 text-lg font-semibold">
              What the record currently says
            </h2>
          </div>
          <p className="text-subtle hidden text-xs sm:block">
            {recordLine(data.record)}
          </p>
        </div>

        <Card className="grid overflow-hidden lg:grid-cols-3">
          <div className="border-border border-b p-5 lg:border-r lg:border-b-0">
            <div className="flex items-center justify-between gap-3">
              <p className="operation-label">Recent run</p>
              <Crosshair className="text-subtle size-4" aria-hidden />
            </div>
            {data.recentForm.length > 0 ? (
              <div className="mt-5 flex gap-2">
                {data.recentForm.map((match) => (
                  <span
                    key={match.id}
                    title={
                      match.playedOn +
                      ': ' +
                      match.goalsFor +
                      '–' +
                      match.goalsAgainst
                    }
                    className={
                      match.result === 'W'
                        ? 'border-positive/35 bg-positive-soft text-positive grid size-9 place-items-center rounded-sm border font-mono text-xs font-bold'
                        : match.result === 'D'
                          ? 'border-warning/35 bg-warning-soft text-warning grid size-9 place-items-center rounded-sm border font-mono text-xs font-bold'
                          : 'border-danger/35 bg-danger-soft text-danger grid size-9 place-items-center rounded-sm border font-mono text-xs font-bold'
                    }
                  >
                    {match.result}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-muted mt-4 text-sm">No recorded form yet.</p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-4">
              {[
                { label: 'Home', record: data.venue.home },
                { label: 'Away', record: data.venue.away },
              ].map(({ label, record }) => (
                <div key={label}>
                  <p className="text-muted flex items-center gap-1.5 text-xs">
                    <MapPin className="size-3" aria-hidden />
                    {label}
                  </p>
                  <p className="tabular mt-2 text-sm font-semibold">
                    {record.wins}W · {record.draws}D · {record.losses}L
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-border border-b p-5 lg:border-r lg:border-b-0">
            <div className="flex items-center justify-between gap-3">
              <p className="operation-label">Squad output</p>
              <Goal className="text-subtle size-4" aria-hidden />
            </div>
            <div className="mt-5 space-y-5">
              <div>
                <p className="text-subtle text-xs">Leading scorer</p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="truncate text-sm font-semibold">
                    {data.topScorers[0]?.player.name ?? 'No scorer recorded'}
                  </p>
                  <p className="tabular text-lg font-semibold">
                    {data.topScorers[0]?.goals ?? '—'}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-subtle text-xs">Leading assister</p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="truncate text-sm font-semibold">
                    {data.topAssisters[0]?.player.name ?? 'No assist recorded'}
                  </p>
                  <p className="tabular text-lg font-semibold">
                    {data.topAssisters[0]?.assists ?? '—'}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-subtle text-xs">Development signal</p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="truncate text-sm font-semibold">
                    {data.mostImproved?.player.name ?? 'Two snapshots required'}
                  </p>
                  <p className="tabular text-positive text-sm font-semibold">
                    {data.mostImproved
                      ? '+' + data.mostImproved.improvement + ' OVR'
                      : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="operation-label">Transfer position</p>
              <CircleDollarSign className="text-subtle size-4" aria-hidden />
            </div>
            <p className="tabular mt-5 text-2xl font-semibold tracking-[-0.04em]">
              {formatMoney(
                data.season.currentTransferBudget,
                context.career.currencyCode,
              )}
            </p>
            <p className="text-subtle mt-1 text-xs">
              Current synchronized budget
            </p>
            <div className="border-border mt-5 grid grid-cols-3 border-t pt-4">
              <div>
                <p className="operation-label">Spend</p>
                <p className="tabular mt-2 text-xs font-semibold">
                  {formatMoney(
                    data.transferSummary.spending,
                    context.career.currencyCode,
                  )}
                </p>
              </div>
              <div>
                <p className="operation-label">Income</p>
                <p className="tabular text-positive mt-2 text-xs font-semibold">
                  {formatMoney(
                    data.transferSummary.income,
                    context.career.currencyCode,
                  )}
                </p>
              </div>
              <div>
                <p className="operation-label">Net</p>
                <p className="tabular mt-2 text-xs font-semibold">
                  {formatMoney(
                    Math.abs(data.transferSummary.netSpend),
                    context.career.currencyCode,
                  )}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
