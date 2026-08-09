import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-muted text-xs font-semibold">
          {label}
          {required ? <span className="text-positive ml-1">*</span> : null}
        </label>
        {hint ? <span className="text-subtle text-[11px]">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p className="text-danger text-xs leading-5" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="border-danger/35 bg-danger-soft text-danger rounded-lg border px-3 py-2 text-sm"
    >
      {message}
    </div>
  );
}
