'use client';

import { Dialog } from '@base-ui/react/dialog';
import { LoaderCircle, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button, buttonClasses } from './button';

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger = false,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'The change could not be completed. Try again.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (pending) return;
        setOpen(nextOpen);
        if (nextOpen) setError(null);
      }}
    >
      <Dialog.Trigger render={trigger as React.ReactElement} />
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop" />
        <Dialog.Viewport className="dialog-viewport">
          <Dialog.Popup className="dialog-popup p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="text-muted mt-2 text-sm leading-6">
                  {description}
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Close"
                disabled={pending}
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'icon',
                  className: '-mt-1 -mr-1',
                })}
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>
            {error ? (
              <p
                role="alert"
                className="border-danger/60 bg-danger-soft text-danger mt-4 rounded-md border px-3 py-2 text-sm"
              >
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex justify-end gap-2">
              <Dialog.Close
                disabled={pending}
                className={buttonClasses({ variant: 'secondary' })}
              >
                Cancel
              </Dialog.Close>
              <Button
                variant={danger ? 'danger' : 'primary'}
                disabled={pending}
                onClick={() => void confirm()}
              >
                {pending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : null}
                {confirmLabel}
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
