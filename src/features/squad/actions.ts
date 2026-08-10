'use server';

import { revalidatePath } from 'next/cache';
import type {
  AddPlayerSnapshotInput,
  ArchivePlayerInput,
  CorrectPlayerSnapshotInput,
  CreateSquadPlayerInput,
  DeletePlayerSnapshotInput,
  UpdatePlayerIdentityInput,
  UpdatePlayerTenureInput,
} from '@/lib/validation';
import { getDb } from '@/server/db/client';
import {
  addPlayerSnapshot,
  archivePlayer,
  createSquadPlayer,
  deletePlayerSnapshot,
  updatePlayerIdentity,
  updatePlayerSnapshot,
  updatePlayerTenure,
} from '@/server/services/player-service';
import { toActionResult } from '@/server/services/result';

export async function createSquadPlayerAction(input: CreateSquadPlayerInput) {
  const result = await toActionResult(() => createSquadPlayer(getDb(), input));
  if (result.ok) revalidatePath(`/careers/${input.careerId}/squad`);
  return result;
}

export async function updatePlayerIdentityAction(
  input: UpdatePlayerIdentityInput,
) {
  const result = await toActionResult(() =>
    updatePlayerIdentity(getDb(), input),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}/squad`);
  return result;
}

export async function updatePlayerTenureAction(input: UpdatePlayerTenureInput) {
  const result = await toActionResult(() =>
    updatePlayerTenure(getDb(), input),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}/squad`);
  return result;
}

export async function archivePlayerAction(input: ArchivePlayerInput) {
  const result = await toActionResult(() => archivePlayer(getDb(), input));
  if (result.ok) revalidatePath(`/careers/${input.careerId}/squad`);
  return result;
}

export async function addPlayerSnapshotAction(input: AddPlayerSnapshotInput) {
  const result = await toActionResult(() => addPlayerSnapshot(getDb(), input));
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/development`);
    revalidatePath(`/careers/${input.careerId}/squad/${input.playerId}`);
    revalidatePath(`/careers/${input.careerId}/overview`);
  }
  return result;
}

export async function updatePlayerSnapshotAction(
  input: CorrectPlayerSnapshotInput,
) {
  const result = await toActionResult(() =>
    updatePlayerSnapshot(getDb(), input),
  );
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/development`);
    revalidatePath(`/careers/${input.careerId}/squad/${input.playerId}`);
  }
  return result;
}

export async function deletePlayerSnapshotAction(
  input: DeletePlayerSnapshotInput,
) {
  const result = await toActionResult(() =>
    deletePlayerSnapshot(getDb(), input),
  );
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/development`);
    revalidatePath(`/careers/${input.careerId}/squad`);
    revalidatePath(`/careers/${input.careerId}/squad/${input.playerId}`);
    revalidatePath(`/careers/${input.careerId}/overview`);
    revalidatePath(`/careers/${input.careerId}/analytics`);
    revalidatePath(`/careers/${input.careerId}/recruitment`);
    revalidatePath(`/careers/${input.careerId}/transfers`);
  }
  return result;
}
