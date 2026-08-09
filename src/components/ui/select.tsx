import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        'border-border-strong bg-surface-soft text-foreground h-10 w-full rounded-lg border px-3 text-sm outline-none',
        'focus:border-cyan focus:ring-cyan/20 focus:ring-2 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
});
