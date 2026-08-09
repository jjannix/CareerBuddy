import Link from 'next/link';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none"
      aria-label="CareerBuddy home"
    >
      <span className="border-positive/40 bg-positive-soft text-positive grid size-8 place-items-center rounded-lg border font-mono text-xs font-bold">
        CB
      </span>
      {!compact ? (
        <span className="text-sm font-semibold tracking-[-0.02em]">
          CareerBuddy
        </span>
      ) : null}
    </Link>
  );
}
