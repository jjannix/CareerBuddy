'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Select } from '@/components/ui/select';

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

export function ContextSwitchers({
  careerId,
  careers,
  seasonId,
  seasons,
  compact = false,
}: {
  careerId: string;
  careers: CareerOption[];
  seasonId: string;
  seasons: SeasonOption[];
  compact?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedSeasonId = searchParams.get('season');
  const activeSeasonId = seasons.some(({ id }) => id === requestedSeasonId)
    ? requestedSeasonId!
    : seasonId;

  function changeCareer(nextCareerId: string) {
    const nextCareer = careers.find((career) => career.id === nextCareerId);
    if (!nextCareer) return;
    const suffix = pathname.split('/careers/' + careerId)[1] || '/overview';
    router.push(
      '/careers/' +
        nextCareer.id +
        suffix +
        '?season=' +
        nextCareer.currentSeasonId,
    );
  }

  function changeSeason(nextSeasonId: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('season', nextSeasonId);
    router.push(pathname + '?' + params.toString());
  }

  return (
    <div
      className={
        compact
          ? 'grid min-w-0 grid-cols-[minmax(0,1fr)_112px] gap-2'
          : 'grid grid-cols-[210px_120px] items-end gap-2'
      }
    >
      <label className="min-w-0">
        <span className={compact ? 'sr-only' : 'operation-label mb-1.5 block'}>
          Career
        </span>
        <Select
          value={careerId}
          onChange={(event) => changeCareer(event.target.value)}
          className="border-border bg-surface-soft h-8 min-w-0 pr-7 text-xs"
          aria-label="Select career"
        >
          {careers.map((career) => (
            <option key={career.id} value={career.id}>
              {career.name}
            </option>
          ))}
        </Select>
      </label>
      <label className="min-w-0">
        <span className={compact ? 'sr-only' : 'operation-label mb-1.5 block'}>
          Season
        </span>
        <Select
          value={activeSeasonId}
          onChange={(event) => changeSeason(event.target.value)}
          className="border-border bg-surface-soft h-8 min-w-0 pr-7 text-xs"
          aria-label="Select season"
        >
          {seasons.map((season) => (
            <option key={season.id} value={season.id}>
              {season.label}
              {season.status === 'CURRENT' ? ' · Current' : ''}
            </option>
          ))}
        </Select>
      </label>
    </div>
  );
}
