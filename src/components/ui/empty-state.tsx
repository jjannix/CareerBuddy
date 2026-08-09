import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from './card';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="grid min-h-64 place-items-center border-dashed px-6 py-10 text-center">
      <div className="max-w-md">
        <span className="border-border bg-surface-raised text-muted mx-auto mb-4 grid size-11 place-items-center rounded-xl border">
          <Icon className="size-5" aria-hidden />
        </span>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-muted mt-2 text-sm leading-6">{description}</p>
        {action ? (
          <div className="mt-5 flex justify-center">{action}</div>
        ) : null}
      </div>
    </Card>
  );
}
