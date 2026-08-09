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

function clubInitials(name: string) {
  return name
    .split(/s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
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
  const seasonQuery = '?season=' + selectedSeasonId;
  const settingsHref =
    '/careers/' + career.id + '/settings/seasons' + seasonQuery;

  return (
    <div className="min-h-screen">
      <header className="border-border bg-background/96 sticky top-0 z-40 hidden border-b backdrop-blur md:block">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-5 px-6 lg:px-8">
          <Brand />
          <span className="bg-border h-8 w-px" aria-hidden />
          <div className="flex min-w-0 items-center gap-3">
            <span className="border-positive/35 bg-positive-soft text-positive grid size-9 shrink-0 place-items-center rounded-md border font-mono text-[11px] font-bold">
              {clubInitials(career.managedClubName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-[-0.02em]">
                {career.managedClubName}
              </span>
              <span className="text-subtle mt-0.5 block truncate font-mono text-[9px] tracking-[0.08em] uppercase">
                {career.name}
              </span>
            </span>
          </div>

          <div className="ml-auto flex items-end gap-2">
            <ContextSwitchers
              careerId={career.id}
              careers={careers}
              seasonId={selectedSeasonId}
              seasons={seasons}
            />
            <Link
              href={settingsHref}
              className="pressable border-border bg-surface-soft text-muted grid size-8 place-items-center rounded-md border"
              aria-label="Career and season settings"
              title="Career and season settings"
            >
              <Settings2 className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="border-border bg-surface-soft border-t">
          <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-6 lg:px-8">
            <DesktopNav careerId={career.id} />
            <p className="operation-label hidden shrink-0 pl-6 xl:block">
              Local workspace · v0.1
            </p>
          </div>
        </div>
      </header>

      <header className="border-border bg-background/96 sticky top-0 z-40 border-b backdrop-blur md:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Brand compact />
          <span className="bg-border h-7 w-px" aria-hidden />
          <span className="border-positive/35 bg-positive-soft text-positive grid size-8 shrink-0 place-items-center rounded-md border font-mono text-[10px] font-bold">
            {clubInitials(career.managedClubName)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold">
              {career.managedClubName}
            </span>
            <span className="text-subtle mt-0.5 block truncate font-mono text-[9px] uppercase">
              Operations desk
            </span>
          </span>
          <Link
            href={settingsHref}
            className="pressable border-border text-muted ml-auto grid size-8 shrink-0 place-items-center rounded-md border"
            aria-label="Career and season settings"
          >
            <Settings2 className="size-3.5" aria-hidden />
          </Link>
        </div>
        <div className="border-border border-t px-4 py-2">
          <ContextSwitchers
            careerId={career.id}
            careers={careers}
            seasonId={selectedSeasonId}
            seasons={seasons}
            compact
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] px-4 py-5 pb-24 sm:px-6 md:px-8 md:py-7 md:pb-10">
        {children}
      </main>
      <MobileBottomNav careerId={career.id} />
    </div>
  );
}
