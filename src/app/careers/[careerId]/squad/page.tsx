import { Plus, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { SquadList } from '@/features/squad/squad-list';
import { resolveCareerPageContext } from '@/server/queries/page-context';
import { listSquadPlayers } from '@/server/queries/squad-queries';

export const metadata: Metadata = { title: 'Squad Room' };

export default async function SquadPage({
  params,
  searchParams,
}: {
  params: Promise<{ careerId: string }>;
  searchParams: Promise<{ season?: string | string[] }>;
}) {
  const context = await resolveCareerPageContext(params, searchParams);
  const squad = await listSquadPlayers(context.career.id);
  const seasonQuery = `?season=${context.selectedSeason.id}`;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={context.selectedSeason.label + ' · Selection pool'}
        title="Squad Room"
        description="The playing group, organised by football unit and current availability."
        actions={
          <ButtonLink
            href={`/careers/${context.career.id}/squad/new${seasonQuery}`}
          >
            <Plus className="size-4" aria-hidden />
            Add player
          </ButtonLink>
        }
      />

      {squad.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Your squad is empty"
          description="Add a player with an in-game observation date, primary position, OVR, squad role, and roster status. The first snapshot and open club tenure are saved together."
          action={
            <ButtonLink
              href={`/careers/${context.career.id}/squad/new${seasonQuery}`}
            >
              Add the first player
            </ButtonLink>
          }
        />
      ) : (
        <SquadList
          rows={squad}
          careerId={context.career.id}
          seasonId={context.selectedSeason.id}
          currencyCode={context.career.currencyCode}
        />
      )}
    </div>
  );
}
