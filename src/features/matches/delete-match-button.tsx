'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { deleteMatchAction } from './actions';

export function DeleteMatchButton({
  careerId,
  matchId,
  seasonId,
}: {
  careerId: string;
  matchId: string;
  seasonId: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="danger" size="sm">
          <Trash2 className="size-3.5" aria-hidden />
          Delete
        </Button>
      }
      title="Delete this match?"
      description="The match and only its appearance rows will be removed. Players and their history remain."
      confirmLabel="Delete match"
      danger
      onConfirm={async () => {
        const result = await deleteMatchAction({ careerId, matchId });
        if (!result.ok) throw new Error(result.error.message);
        router.push(`/careers/${careerId}/matches?season=${seasonId}`);
        router.refresh();
      }}
    />
  );
}
