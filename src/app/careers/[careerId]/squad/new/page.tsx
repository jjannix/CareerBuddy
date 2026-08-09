import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { SquadPlayerForm } from '@/features/squad/squad-player-form';
import { resolveCareerPageContext } from '@/server/queries/page-context';

export const metadata: Metadata = { title: 'Add player' };

export default async function NewSquadPlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-6">
      <ButtonLink
        href={`/careers/${context.career.id}/squad${seasonQuery}`}
        variant="ghost"
        size="sm"
        className="-ml-3"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Squad
      </ButtonLink>
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Squad room'}
        title="Add squad player"
        description="Add the essentials plus the in-game date for the first observation. Optional identity, ratings, contract, and joining details can stay sparse."
      />
      <SquadPlayerForm
        careerId={context.career.id}
        seasonId={context.selectedSeason.id}
      />
    </div>
  );
}
