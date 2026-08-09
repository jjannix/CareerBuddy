'use client';

import { Search } from 'lucide-react';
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

function roleLabel(role: SquadRow['tenure']['squadRole']) {
  return role === 'FIRST_TEAM'
    ? 'First team'
    : role === 'ROTATION'
      ? 'Rotation'
      : 'Prospect';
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

  return (
    <div className="space-y-4">
      <Card className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <label className="relative">
          <span className="sr-only">Search squad</span>
          <Search className="text-subtle pointer-events-none absolute top-3 left-3 size-4" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search player or nationality"
            className="pl-9"
          />
        </label>
        <Select
          value={position}
          onChange={(event) =>
            setPosition(event.target.value as PositionCode | 'ALL')
          }
          aria-label="Filter by position"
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
        >
          <option value="ALL">All statuses</option>
          {(
            ['ACTIVE', 'LOANED_OUT', 'TRANSFER_LISTED', 'LEAVING'] as const
          ).map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </Select>
      </Card>

      <p className="text-subtle text-xs">
        {filtered.length} of {rows.length} active squad records
      </p>

      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Pos</th>
                <th>OVR</th>
                <th>Role</th>
                <th>Status</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.player.id} className="hover-row">
                  <td>
                    <Link
                      href={`/careers/${careerId}/squad/${row.player.id}?season=${seasonId}`}
                      className="focus-visible:text-cyan font-semibold"
                    >
                      {row.player.name}
                    </Link>
                    <p className="text-subtle mt-0.5 text-xs">
                      {row.player.nationality ?? 'Nationality unknown'}
                    </p>
                  </td>
                  <td className="text-muted font-mono text-xs">
                    {row.positions.map((item) => item.positionCode).join(' · ')}
                  </td>
                  <td className="tabular text-lg font-semibold">
                    {row.latestSnapshot?.overall ?? '—'}
                  </td>
                  <td className="text-muted text-sm">
                    {roleLabel(row.tenure.squadRole)}
                  </td>
                  <td>
                    <Badge
                      tone={
                        row.tenure.rosterStatus === 'ACTIVE'
                          ? 'positive'
                          : row.tenure.rosterStatus === 'TRANSFER_LISTED'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {statusLabels[row.tenure.rosterStatus]}
                    </Badge>
                  </td>
                  <td className="tabular text-muted text-sm">
                    {formatMoney(row.latestSnapshot?.marketValue, currencyCode)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-3 md:hidden">
        {filtered.map((row) => (
          <Link
            key={row.player.id}
            href={`/careers/${careerId}/squad/${row.player.id}?season=${seasonId}`}
            className="pressable border-border bg-surface rounded-xl border p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{row.player.name}</p>
                <p className="text-muted mt-1 font-mono text-xs">
                  {row.positions.map((item) => item.positionCode).join(' · ')}
                </p>
              </div>
              <span className="tabular border-positive/25 bg-positive-soft text-positive grid size-11 place-items-center rounded-lg border text-lg font-semibold">
                {row.latestSnapshot?.overall ?? '—'}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Badge
                tone={
                  row.tenure.rosterStatus === 'ACTIVE' ? 'positive' : 'neutral'
                }
              >
                {statusLabels[row.tenure.rosterStatus]}
              </Badge>
              <span className="tabular text-muted text-xs">
                {formatMoney(row.latestSnapshot?.marketValue, currencyCode)}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="border-border text-muted rounded-xl border border-dashed p-8 text-center text-sm">
          No squad players match these filters.
        </p>
      ) : null}
    </div>
  );
}
