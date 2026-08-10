import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'positive' | 'warning' | 'danger' | 'cyan';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] uppercase',
        tone === 'neutral' && 'border-border bg-surface-soft text-muted',
        tone === 'positive' &&
          'border-positive/60 bg-positive-soft text-positive',
        tone === 'warning' && 'border-warning/60 bg-warning-soft text-warning',
        tone === 'danger' && 'border-danger/60 bg-danger-soft text-danger',
        tone === 'cyan' && 'border-cyan/60 bg-cyan/10 text-cyan',
        className,
      )}
      {...props}
    />
  );
}
