import Link from 'next/link';
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'icon';

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    'pressable inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold outline-none disabled:pointer-events-none disabled:opacity-60',
    'focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    variant === 'primary' &&
      'border border-positive bg-positive text-[#0a1208] hover:brightness-110',
    variant === 'secondary' &&
      'border border-border-strong bg-surface-soft text-foreground hover:bg-surface-raised',
    variant === 'ghost' &&
      'border border-transparent bg-transparent text-muted hover:bg-surface-soft hover:text-foreground',
    variant === 'danger' &&
      'border border-danger bg-danger-soft text-danger hover:bg-danger/15',
    size === 'sm' && 'h-8 px-3 text-xs',
    size === 'md' && 'h-10 px-4 text-sm',
    size === 'icon' && 'size-9 p-0',
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
}

export function ButtonLink({
  href,
  children,
  variant,
  size,
  className,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
}) {
  return (
    <Link
      href={href}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {children}
    </Link>
  );
}
