'use server';

import { revalidatePath } from 'next/cache';
import type {
  CreateMatchInput,
  DeleteMatchInput,
  UpdateMatchInput,
} from '@/lib/validation';
import { getDb } from '@/server/db/client';
import {
  createMatch,
  deleteMatch,
  updateMatch,
} from '@/server/services/match-service';
import { toActionResult } from '@/server/services/result';

function revalidateMatchViews(careerId: string) {
  revalidatePath(`/careers/${careerId}/matches`);
  revalidatePath(`/careers/${careerId}/overview`);
  revalidatePath(`/careers/${careerId}/analytics`);
}

export async function createMatchAction(input: CreateMatchInput) {
  const result = await toActionResult(() => createMatch(getDb(), input));
  if (result.ok) revalidateMatchViews(input.careerId);
  return result;
}

export async function updateMatchAction(input: UpdateMatchInput) {
  const result = await toActionResult(() => updateMatch(getDb(), input));
  if (result.ok) revalidateMatchViews(input.careerId);
  return result;
}

export async function deleteMatchAction(input: DeleteMatchInput) {
  const result = await toActionResult(() => deleteMatch(getDb(), input));
  if (result.ok) revalidateMatchViews(input.careerId);
  return result;
}
