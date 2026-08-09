'use client';

import {
  ArrowLeftRight,
  BarChart3,
  Crosshair,
  Gauge,
  LayoutDashboard,
  Settings2,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/cn';

const items = [
  {
    segment: 'overview',
    label: 'The Desk',
    shortLabel: 'Desk',
    icon: LayoutDashboard,
  },
  { segment: 'squad', label: 'Squad Room', shortLabel: 'Squad', icon: Users },
  {
    segment: 'matches',
    label: 'Match Centre',
    shortLabel: 'Matches',
    icon: Crosshair,
  },
  {
    segment: 'development',
    label: 'Player Lab',
    shortLabel: 'Develop',
    icon: TrendingUp,
  },
  {
    segment: 'recruitment',
    label: 'Scouting',
    shortLabel: 'Scout',
    icon: Gauge,
  },
  {
    segment: 'transfers',
    label: 'Transfers',
    shortLabel: 'Transfers',
    icon: ArrowLeftRight,
  },
  {
    segment: 'analytics',
    label: 'Analysis',
    shortLabel: 'Analysis',
    icon: BarChart3,
  },
] as const;

function careerHref(
  careerId: string,
  segment: string,
  seasonId: string | null,
) {
  return (
    '/careers/' +
    careerId +
    '/' +
    segment +
    (seasonId ? '?season=' + seasonId : '')
  );
}

export function DesktopNav({ careerId }: { careerId: string }) {
  const pathname = usePathname();
  const seasonId = useSearchParams().get('season');

  return (
    <nav
      aria-label="Career work areas"
      className="flex min-w-0 items-center gap-1 overflow-x-auto"
    >
      {items.map(({ segment, label, icon: Icon }) => {
        const active = pathname.includes('/' + segment);
        return (
          <Link
            key={segment}
            href={careerHref(careerId, segment, seasonId)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'pressable flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-semibold',
              active
                ? 'border-positive text-foreground'
                : 'text-muted border-transparent',
            )}
          >
            <Icon
              className={cn(
                'size-3.5',
                active ? 'text-positive' : 'text-subtle',
              )}
              aria-hidden
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

const bottomItems = items.filter((item) =>
  ['overview', 'squad', 'matches'].includes(item.segment),
);

export function MobileBottomNav({ careerId }: { careerId: string }) {
  const pathname = usePathname();
  const seasonId = useSearchParams().get('season');

  return (
    <nav
      aria-label="Primary career navigation"
      className="border-border bg-surface/96 fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      {bottomItems.map(({ segment, shortLabel, icon: Icon }) => {
        const active = pathname.includes('/' + segment);
        return (
          <Link
            key={segment}
            href={careerHref(careerId, segment, seasonId)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-semibold',
              active ? 'text-foreground' : 'text-subtle',
            )}
          >
            {active ? (
              <span className="bg-positive absolute top-0 h-0.5 w-8" />
            ) : null}
            <Icon
              className={cn('size-4', active ? 'text-positive' : 'text-subtle')}
              aria-hidden
            />
            {shortLabel}
          </Link>
        );
      })}
      <MobileMore careerId={careerId} />
    </nav>
  );
}

function MobileMore({ careerId }: { careerId: string }) {
  const pathname = usePathname();
  const seasonId = useSearchParams().get('season');
  const hrefs = [
    ...items.filter(
      (item) => !['overview', 'squad', 'matches'].includes(item.segment),
    ),
    {
      segment: 'settings/seasons',
      label: 'Career settings',
      shortLabel: 'Settings',
      icon: Settings2,
    },
  ];
  const active = hrefs.some((item) => pathname.includes('/' + item.segment));

  return (
    <details className="group relative">
      <summary
        className={cn(
          'relative flex min-h-14 list-none flex-col items-center justify-center gap-1 text-[10px] font-semibold',
          active ? 'text-foreground' : 'text-subtle',
        )}
      >
        {active ? (
          <span className="bg-positive absolute top-0 h-0.5 w-8" />
        ) : null}
        <Settings2
          className={cn('size-4', active ? 'text-positive' : 'text-subtle')}
          aria-hidden
        />
        More
      </summary>
      <div className="border-border-strong bg-surface-raised absolute right-0 bottom-[calc(100%+0.5rem)] w-56 rounded-lg border p-2 shadow-2xl">
        <p className="operation-label px-3 pt-2 pb-2">Work areas</p>
        {hrefs.map(({ segment, label, icon: Icon }) => (
          <Link
            key={segment}
            href={careerHref(careerId, segment, seasonId)}
            className="text-muted hover-row flex h-10 items-center gap-3 rounded-md px-3 text-sm"
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        ))}
      </div>
    </details>
  );
}
