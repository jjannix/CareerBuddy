import type { LucideIcon } from 'lucide-react';
import { Card } from './card';

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'positive' | 'warning';
}) {
  return (
    <Card className="min-h-32 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-muted text-xs font-medium">{label}</p>
        {Icon ? (
          <Icon
            className={
              tone === 'positive'
                ? 'text-positive size-4'
                : tone === 'warning'
                  ? 'text-warning size-4'
                  : 'text-subtle size-4'
            }
            aria-hidden
          />
        ) : null}
      </div>
      <p className="tabular mt-5 text-2xl font-semibold tracking-[-0.04em]">
        {value}
      </p>
      {detail ? <p className="text-subtle mt-1 text-xs">{detail}</p> : null}
    </Card>
  );
}
