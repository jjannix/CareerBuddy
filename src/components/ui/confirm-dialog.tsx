'use client';

import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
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
  return (
    <Dialog.Root>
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
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'icon',
                  className: '-mt-1 -mr-1',
                })}
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Dialog.Close className={buttonClasses({ variant: 'secondary' })}>
                Cancel
              </Dialog.Close>
              <Dialog.Close
                render={
                  <Button
                    variant={danger ? 'danger' : 'primary'}
                    onClick={() => void onConfirm()}
                  />
                }
              >
                {confirmLabel}
              </Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
