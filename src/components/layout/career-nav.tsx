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
  { segment: 'overview', label: 'Overview', icon: LayoutDashboard },
  { segment: 'squad', label: 'Squad', icon: Users },
  { segment: 'development', label: 'Development', icon: TrendingUp },
  { segment: 'matches', label: 'Matches', icon: Crosshair },
  { segment: 'transfers', label: 'Transfers', icon: ArrowLeftRight },
  { segment: 'recruitment', label: 'Recruitment', icon: Gauge },
  { segment: 'analytics', label: 'Analytics', icon: BarChart3 },
] as const;

function careerHref(
  careerId: string,
  segment: string,
  seasonId: string | null,
) {
  return `/careers/${careerId}/${segment}${seasonId ? `?season=${seasonId}` : ''}`;
}

export function DesktopNav({ careerId }: { careerId: string }) {
  const pathname = usePathname();
  const seasonId = useSearchParams().get('season');
  return (
    <nav aria-label="Career sections" className="space-y-1">
      {items.map(({ segment, label, icon: Icon }) => {
        const href = careerHref(careerId, segment, seasonId);
        const active = pathname.includes(`/${segment}`);
        return (
          <Link
            key={segment}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'pressable flex h-10 items-center gap-3 rounded-lg border px-3 text-sm font-medium',
              active
                ? 'border-positive/25 bg-positive-soft text-positive'
                : 'text-muted border-transparent',
            )}
          >
            <Icon className="size-4" aria-hidden />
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
      className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      {bottomItems.map(({ segment, label, icon: Icon }) => {
        const href = careerHref(careerId, segment, seasonId);
        const active = pathname.includes(`/${segment}`);
        return (
          <Link
            key={segment}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[10px] font-semibold',
              active ? 'text-positive' : 'text-subtle',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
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
    { segment: 'settings/seasons', label: 'Seasons', icon: Settings2 },
  ];
  const active = hrefs.some((item) => pathname.includes(`/${item.segment}`));

  return (
    <details className="group relative">
      <summary
        className={cn(
          'flex min-h-14 list-none flex-col items-center justify-center gap-1 rounded-lg text-[10px] font-semibold',
          active ? 'text-positive' : 'text-subtle',
        )}
      >
        <Settings2 className="size-4" aria-hidden />
        More
      </summary>
      <div className="border-border-strong bg-surface-raised absolute right-0 bottom-[calc(100%+0.5rem)] w-56 rounded-xl border p-2 shadow-2xl">
        {hrefs.map(({ segment, label, icon: Icon }) => (
          <Link
            key={segment}
            href={careerHref(careerId, segment, seasonId)}
            className="text-muted flex h-10 items-center gap-3 rounded-lg px-3 text-sm"
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        ))}
      </div>
    </details>
  );
}
