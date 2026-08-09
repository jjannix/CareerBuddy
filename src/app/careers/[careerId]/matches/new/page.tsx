import { ArrowLeft, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { MatchForm } from '@/features/matches/match-form';
import {
  getMatchEntryOptions,
  getPreviousMatchTemplate,
} from '@/server/queries/match-queries';
import { resolveCareerPageContext } from '@/server/queries/page-context';
import { listLineupOptions } from '@/server/queries/squad-queries';

export const metadata: Metadata = { title: 'Record match' };

export default async function NewMatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const [players, previous, options] = await Promise.all([
    listLineupOptions(context.career.id),
    getPreviousMatchTemplate(context.career.id, context.selectedSeason.id),
    getMatchEntryOptions(context.career.id),
  ]);
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-6">
      <ButtonLink
        href={`/careers/${context.career.id}/matches${seasonQuery}`}
        variant="ghost"
        size="sm"
        className="-ml-3"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Matches
      </ButtonLink>
      <PageHeader
        eyebrow={context.selectedSeason.label}
        title="Record match"
        description="Quick entry stays compact; expand detailed entry for team metrics, minutes, ratings, cards, and injuries."
      />

      {players.length < 11 ? (
        <Card className="border-warning/30 bg-warning-soft p-6">
          <Users className="text-warning mb-4 size-7" aria-hidden />
          <h2 className="font-semibold">Add at least eleven squad players</h2>
          <p className="text-muted mt-2 text-sm leading-6">
            A match cannot be submitted without exactly eleven starters. You
            currently have {players.length} eligible squad records.
          </p>
          <ButtonLink
            href={`/careers/${context.career.id}/squad/new${seasonQuery}`}
            variant="secondary"
            size="sm"
            className="mt-5"
          >
            Add player
          </ButtonLink>
        </Card>
      ) : (
        <MatchForm
          careerId={context.career.id}
          seasonId={context.selectedSeason.id}
          players={players}
          previous={previous}
          options={options}
        />
      )}
    </div>
  );
}
