import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DomainError } from '@/domain/errors/domain-error';
import { AppShell } from '@/components/layout/app-shell';
import { getCareerContext, listCareers } from '@/server/queries/career-queries';

export const dynamic = 'force-dynamic';

async function loadLayoutData(careerId: string) {
  try {
    return await Promise.all([getCareerContext(careerId), listCareers()]);
  } catch (error) {
    if (error instanceof DomainError && error.code === 'NOT_FOUND') {
      notFound();
    }
    throw error;
  }
}

export default async function CareerLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ careerId: string }>;
}) {
  const { careerId } = await params;

  const [context, careerOptions] = await loadLayoutData(careerId);

  return (
    <AppShell
      career={{
        id: context.career.id,
        name: context.career.name,
        managedClubName: context.career.managedClubName,
      }}
      careers={careerOptions.map((career) => ({
        id: career.id,
        name: career.name,
        currentSeasonId: career.currentSeasonId,
      }))}
      seasons={context.seasons.map((season) => ({
        id: season.id,
        label: season.label,
        status: season.status,
      }))}
      selectedSeasonId={context.currentSeason.id}
    >
      {children}
    </AppShell>
  );
}
