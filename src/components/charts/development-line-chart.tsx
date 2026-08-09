'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoney } from '@/lib/money';

interface SnapshotPoint {
  id: string;
  recordedOn: string;
  overall: number;
  marketValue: number | null;
}

export function DevelopmentLineChart({
  snapshots,
  metric = 'overall',
  currencyCode = 'EUR',
}: {
  snapshots: SnapshotPoint[];
  metric?: 'overall' | 'marketValue';
  currencyCode?: string;
}) {
  const data = snapshots.map((snapshot) => ({
    date: snapshot.recordedOn,
    value:
      metric === 'overall'
        ? snapshot.overall
        : snapshot.marketValue === null
          ? null
          : snapshot.marketValue / 100,
  }));

  return (
    <div className="h-56 w-full" aria-label={metric + ' development chart'}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 8, bottom: 0, left: -22 }}
        >
          <CartesianGrid
            stroke="#253039"
            strokeDasharray="3 5"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tick={{ fill: '#64736f', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={
              metric === 'overall'
                ? ['dataMin - 2', 'dataMax + 2']
                : ['auto', 'auto']
            }
            tick={{ fill: '#64736f', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) =>
              metric === 'overall'
                ? String(value)
                : formatMoney(value * 100, currencyCode)
            }
          />
          <Tooltip
            cursor={{ stroke: '#35444f', strokeWidth: 1 }}
            contentStyle={{
              background: '#151c22',
              border: '1px solid #35444f',
              borderRadius: 10,
              color: '#f3f7f5',
              fontSize: 12,
            }}
            formatter={(value) => [
              metric === 'overall'
                ? String(value)
                : formatMoney(Number(value) * 100, currencyCode, false),
              metric === 'overall' ? 'OVR' : 'Value',
            ]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={metric === 'overall' ? '#61d095' : '#66cbd3'}
            strokeWidth={2}
            dot={{ r: 3, fill: '#10151a', strokeWidth: 2 }}
            activeDot={{ r: 4, fill: '#f3f7f5', strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
