import { Settings2 } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Brand } from './brand';
import { ContextSwitchers } from './context-switchers';
import { DesktopNav, MobileBottomNav } from './career-nav';

interface CareerOption {
  id: string;
  name: string;
  currentSeasonId: string;
}

interface SeasonOption {
  id: string;
  label: string;
  status: 'CURRENT' | 'COMPLETED';
}

export function AppShell({
  career,
  careers,
  seasons,
  selectedSeasonId,
  children,
}: {
  career: { id: string; name: string; managedClubName: string };
  careers: CareerOption[];
  seasons: SeasonOption[];
  selectedSeasonId: string;
  children: ReactNode;
}) {
  const seasonQuery = `?season=${selectedSeasonId}`;
  return (
    <div className="min-h-screen md:grid md:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="border-border bg-surface-soft sticky top-0 hidden h-screen flex-col border-r p-4 md:flex">
        <div className="px-2 py-2">
          <Brand />
        </div>
        <div className="mt-5">
          <ContextSwitchers
            careerId={career.id}
            careers={careers}
            seasonId={selectedSeasonId}
            seasons={seasons}
          />
        </div>
        <div className="bg-border my-5 h-px" />
        <DesktopNav careerId={career.id} />
        <div className="border-border mt-auto border-t pt-4">
          <Link
            href={`/careers/${career.id}/settings/seasons${seasonQuery}`}
            className="pressable text-muted flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium"
          >
            <Settings2 className="size-4" aria-hidden />
            Career settings
          </Link>
          <p className="text-subtle mt-4 px-3 text-[10px] leading-4">
            Local data · v0.1
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-border bg-background/95 sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 backdrop-blur md:hidden">
          <Brand compact />
          <div className="min-w-0 text-right">
            <p className="truncate text-xs font-semibold">
              {career.managedClubName}
            </p>
            <p className="text-subtle text-[10px]">
              {seasons.find((season) => season.id === selectedSeasonId)?.label}
            </p>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 pb-24 sm:px-6 md:px-8 md:py-8 md:pb-10">
          {children}
        </main>
      </div>
      <MobileBottomNav careerId={career.id} />
    </div>
  );
}
