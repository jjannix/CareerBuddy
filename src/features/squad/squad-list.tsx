'use client';

import { Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { PositionCode, RosterStatus } from '@/domain/model/enums';
import { POSITION_CODES } from '@/domain/model/enums';
import { formatMoney } from '@/lib/money';

interface SquadRow {
  player: {
    id: string;
    name: string;
    nationality: string | null;
  };
  tenure: {
    squadRole: 'FIRST_TEAM' | 'ROTATION' | 'PROSPECT';
    rosterStatus: RosterStatus;
  };
  positions: Array<{ positionCode: string; sortOrder: number }>;
  latestSnapshot: {
    overall: number;
    marketValue: number | null;
    recordedOn: string;
  } | null;
}

const statusLabels: Record<RosterStatus, string> = {
  ACTIVE: 'Active',
  LOANED_OUT: 'Loaned out',
  TRANSFER_LISTED: 'Transfer listed',
  LEAVING: 'Leaving',
  SOLD: 'Sold',
  RETIRED: 'Retired',
  RELEASED: 'Released',
};

const units = [
  { id: 'goalkeepers', label: 'Goalkeepers', codes: ['GK'] },
  {
    id: 'defence',
    label: 'Defensive unit',
    codes: ['RB', 'RWB', 'CB', 'LB', 'LWB'],
  },
  {
    id: 'midfield',
    label: 'Midfield unit',
    codes: ['CDM', 'CM', 'CAM', 'RM', 'LM'],
  },
  {
    id: 'attack',
    label: 'Attacking unit',
    codes: ['RW', 'LW', 'CF', 'ST'],
  },
] as const;

function roleLabel(role: SquadRow['tenure']['squadRole']) {
  return role === 'FIRST_TEAM'
    ? 'First team'
    : role === 'ROTATION'
      ? 'Rotation'
      : 'Prospect';
}

function rowUnit(row: SquadRow) {
  const primary = row.positions[0]?.positionCode;
  return (
    units.find((unit) =>
      (unit.codes as readonly string[]).includes(primary ?? ''),
    )?.id ?? 'unassigned'
  );
}

export function SquadList({
  rows,
  careerId,
  seasonId,
  currencyCode,
}: {
  rows: SquadRow[];
  careerId: string;
  seasonId: string;
  currencyCode: string;
}) {
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState<PositionCode | 'ALL'>('ALL');
  const [status, setStatus] = useState<RosterStatus | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('en');
    return rows.filter(
      (row) =>
        (!query ||
          row.player.name.toLocaleLowerCase('en').includes(query) ||
          row.player.nationality?.toLocaleLowerCase('en').includes(query)) &&
        (position === 'ALL' ||
          row.positions.some((item) => item.positionCode === position)) &&
        (status === 'ALL' || row.tenure.rosterStatus === status),
    );
  }, [position, rows, search, status]);

  const groupedRows = [
    ...units.map((unit) => ({
      id: unit.id,
      label: unit.label,
      rows: filtered.filter((row) => rowUnit(row) === unit.id),
    })),
    {
      id: 'unassigned',
      label: 'Unassigned',
      rows: filtered.filter((row) => rowUnit(row) === 'unassigned'),
    },
  ].filter((group) => group.rows.length > 0);

  const summary = [
    { label: 'Registered', value: rows.length },
    {
      label: 'First team',
      value: rows.filter((row) => row.tenure.squadRole === 'FIRST_TEAM').length,
    },
    {
      label: 'Rotation',
      value: rows.filter((row) => row.tenure.squadRole === 'ROTATION').length,
    },
    {
      label: 'Prospects',
      value: rows.filter((row) => row.tenure.squadRole === 'PROSPECT').length,
    },
    {
      label: 'Needs attention',
      value: rows.filter((row) => row.tenure.rosterStatus !== 'ACTIVE').length,
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="grid grid-cols-2 overflow-hidden sm:grid-cols-5">
        {summary.map((item) => (
          <div
            key={item.label}
            className="border-border border-r border-b px-4 py-3 last:border-r-0 sm:border-b-0"
          >
            <p className="operation-label">{item.label}</p>
            <p className="tabular mt-2 text-xl font-semibold">{item.value}</p>
          </div>
        ))}
      </Card>

      <div className="border-border bg-surface-soft flex flex-col gap-3 rounded-lg border p-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2 lg:pr-2">
          <SlidersHorizontal className="text-subtle size-4" aria-hidden />
          <span className="operation-label">Squad view</span>
        </div>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search squad</span>
          <Search className="text-subtle pointer-events-none absolute top-3 left-3 size-4" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search player or nationality"
            className="bg-background pl-9"
          />
        </label>
        <Select
          value={position}
          onChange={(event) =>
            setPosition(event.target.value as PositionCode | 'ALL')
          }
          aria-label="Filter by position"
          className="lg:w-40"
        >
          <option value="ALL">All positions</option>
          {POSITION_CODES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </Select>
        <Select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as RosterStatus | 'ALL')
          }
          aria-label="Filter by roster status"
          className="lg:w-44"
        >
          <option value="ALL">All availability</option>
          {(
            ['ACTIVE', 'LOANED_OUT', 'TRANSFER_LISTED', 'LEAVING'] as const
          ).map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-muted text-xs">
          Showing {filtered.length} of {rows.length} players
        </p>
        <p className="operation-label hidden sm:block">
          Grouped by primary position
        </p>
      </div>

      {groupedRows.length > 0 ? (
        <div className="space-y-3">
          {groupedRows.map((group) => (
            <section
              key={group.id}
              aria-labelledby={'unit-' + group.id}
              className="border-border bg-surface overflow-hidden rounded-lg border"
            >
              <div className="border-border bg-surface-soft flex items-center justify-between border-b px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="bg-positive h-4 w-0.5" aria-hidden />
                  <h2 id={'unit-' + group.id} className="text-sm font-semibold">
                    {group.label}
                  </h2>
                </div>
                <Badge tone="neutral">{group.rows.length} players</Badge>
              </div>
              <div className="bg-border grid gap-px sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {group.rows.map((row) => {
                  const primary = row.positions[0]?.positionCode ?? '—';
                  const secondary = row.positions
                    .slice(1)
                    .map((item) => item.positionCode)
                    .join(' · ');
                  return (
                    <Link
                      key={row.player.id}
                      href={
                        '/careers/' +
                        careerId +
                        '/squad/' +
                        row.player.id +
                        '?season=' +
                        seasonId
                      }
                      className="pressable hover-row bg-surface flex min-w-0 items-center gap-3 p-4"
                    >
                      <span className="border-border bg-background text-muted grid size-10 shrink-0 place-items-center rounded-md border font-mono text-[11px] font-bold">
                        {primary}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm font-semibold">
                            {row.player.name}
                          </span>
                          {row.tenure.rosterStatus !== 'ACTIVE' ? (
                            <span
                              className={
                                row.tenure.rosterStatus === 'TRANSFER_LISTED'
                                  ? 'bg-warning size-1.5 shrink-0 rounded-full'
                                  : 'bg-cyan size-1.5 shrink-0 rounded-full'
                              }
                              title={statusLabels[row.tenure.rosterStatus]}
                            />
                          ) : null}
                        </span>
                        <span className="text-subtle mt-1 block truncate text-[11px]">
                          {roleLabel(row.tenure.squadRole)}
                          {' · '}
                          {secondary ||
                            row.player.nationality ||
                            'No secondary position'}
                        </span>
                        <span className="text-muted mt-2 block font-mono text-[10px]">
                          {formatMoney(
                            row.latestSnapshot?.marketValue,
                            currencyCode,
                          )}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="operation-label block">OVR</span>
                        <span className="tabular mt-1 block text-2xl font-semibold tracking-[-0.06em]">
                          {row.latestSnapshot?.overall ?? '—'}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="border-border text-muted rounded-lg border border-dashed p-10 text-center text-sm">
          No squad players match this view.
        </p>
      )}
    </div>
  );
}
