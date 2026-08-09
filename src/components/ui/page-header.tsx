import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="border-border flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow ? <p className="operation-label mb-2">{eyebrow}</p> : null}
        <h1 className="text-[1.75rem] font-semibold tracking-[-0.04em] sm:text-[2rem]">
          {title}
        </h1>
        {description ? (
          <p className="text-muted mt-2 max-w-2xl text-sm leading-6">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
