import { CalendarPlus, Crosshair } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { formatDateOnly } from '@/lib/dates';
import { listMatches } from '@/server/queries/match-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Matches' };

function resultTone(goalsFor: number, goalsAgainst: number) {
  return goalsFor > goalsAgainst
    ? 'positive'
    : goalsFor < goalsAgainst
      ? 'danger'
      : 'warning';
}

export default async function MatchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const rows = await listMatches(context.career.id, context.selectedSeason.id);
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label}
        title="Matches"
        description="Quick results and detailed metrics share one editable record. Recent lineup choices prefill the next entry."
        actions={
          <ButtonLink
            href={`/careers/${context.career.id}/matches/new${seasonQuery}`}
          >
            <CalendarPlus className="size-4" aria-hidden />
            Record match
          </ButtonLink>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={Crosshair}
          title="No matches recorded"
          description="Record a result with exactly eleven starters. Formation, competition, and opponent names can be created as you type."
          action={
            <ButtonLink
              href={`/careers/${context.career.id}/matches/new${seasonQuery}`}
            >
              Record the first match
            </ButtonLink>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-border divide-y">
            {rows.map((match) => (
              <Link
                key={match.id}
                href={`/careers/${context.career.id}/matches/${match.id}${seasonQuery}`}
                className="pressable hover-row grid gap-3 p-4 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center"
              >
                <div>
                  <p className="text-muted text-xs font-medium">
                    {formatDateOnly(match.playedOn)}
                  </p>
                  <p className="text-subtle mt-1 text-[10px]">{match.venue}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{match.opponentName}</p>
                  <p className="text-subtle mt-1 truncate text-xs">
                    {match.competitionName} · {match.formationLabel}
                  </p>
                </div>
                <Badge
                  tone={resultTone(match.goalsFor, match.goalsAgainst)}
                  className="tabular w-fit text-sm"
                >
                  {match.goalsFor}–{match.goalsAgainst}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
