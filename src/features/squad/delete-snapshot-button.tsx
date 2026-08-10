'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { deletePlayerSnapshotAction } from './actions';

export function DeleteSnapshotButton({
  careerId,
  playerId,
  snapshotId,
}: {
  careerId: string;
  playerId: string;
  snapshotId: string;
}) {
  const router = useRouter();

  return (
    <ConfirmDialog
      trigger={
        <Button variant="danger" size="sm" aria-label="Delete this snapshot">
          <Trash2 className="size-3.5" aria-hidden />
          Delete
        </Button>
      }
      title="Delete this snapshot?"
      description="This dated observation will be removed. Other snapshots, match history, and the player profile will remain."
      confirmLabel="Delete snapshot"
      danger
      onConfirm={async () => {
        const result = await deletePlayerSnapshotAction({
          careerId,
          playerId,
          snapshotId,
        });
        if (!result.ok) throw new Error(result.error.message);
        router.refresh();
      }}
    />
  );
}
