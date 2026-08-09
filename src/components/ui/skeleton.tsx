import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        'border-border bg-surface animate-pulse rounded-xl border motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}
