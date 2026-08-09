'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const databaseMissing =
    error.message.includes('no such table') ||
    error.message.includes('SQLITE_CANTOPEN');

  return (
    <main className="grid min-h-screen place-items-center px-6">
      <section className="border-border bg-surface max-w-lg rounded-2xl border p-7">
        <AlertTriangle className="text-warning mb-5 size-9" aria-hidden />
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          {databaseMissing
            ? 'The local database is not ready'
            : 'CareerBuddy hit a local error'}
        </h1>
        <p className="text-muted mt-3 text-sm leading-6">
          {databaseMissing
            ? 'Run npm run db:migrate from this project, then try again.'
            : 'Your data was not changed. Check the terminal for diagnostic details and retry.'}
        </p>
        <Button onClick={reset} className="mt-6">
          <RotateCcw className="size-4" />
          Try again
        </Button>
      </section>
    </main>
  );
}
