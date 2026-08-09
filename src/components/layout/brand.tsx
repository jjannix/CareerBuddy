import Link from 'next/link';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-3 rounded-md focus-visible:outline-none"
      aria-label="CareerBuddy home"
    >
      <span className="border-positive/50 bg-positive text-background grid size-9 place-items-center rounded-md border font-mono text-[11px] font-black tracking-[-0.04em]">
        CB
      </span>
      {!compact ? (
        <span className="leading-none">
          <span className="block text-sm font-semibold tracking-[-0.025em]">
            CareerBuddy
          </span>
          <span className="text-subtle mt-1 block font-mono text-[9px] tracking-[0.12em] uppercase">
            Career operations
          </span>
        </span>
      ) : null}
    </Link>
  );
}
