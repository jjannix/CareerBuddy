import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

type AccessibleControlProps = {
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  required?: boolean;
};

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
  const hintId = htmlFor && hint ? `${htmlFor}-hint` : undefined;
  const errorId = htmlFor && error ? `${htmlFor}-error` : undefined;
  let control = children;

  if (htmlFor && isValidElement<AccessibleControlProps>(children)) {
    const describedBy = [
      children.props['aria-describedby'],
      hintId,
      errorId,
    ]
      .filter(Boolean)
      .join(' ');
    control = cloneElement(
      children as ReactElement<AccessibleControlProps>,
      {
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : children.props['aria-invalid'],
        required: required || children.props.required,
      },
    );
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-muted text-xs font-semibold">
          {label}
          {required ? <span className="text-positive ml-1">*</span> : null}
        </label>
        {hint ? (
          <span id={hintId} className="text-subtle text-[11px]">
            {hint}
          </span>
        ) : null}
      </div>
      {control}
      {error ? (
        <p
          id={errorId}
          className="text-danger text-xs leading-5"
          role="alert"
        >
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
      className="border-danger/60 bg-danger-soft text-danger rounded-lg border px-3 py-2 text-sm"
    >
      {message}
    </div>
  );
}
