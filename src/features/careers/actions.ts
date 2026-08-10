'use server';

import { revalidatePath } from 'next/cache';
import { getDb } from '@/server/db/client';
import {
  archiveCareer,
  createCareer,
  startNextSeason,
  updateCareer,
  updateSeasonBudget,
} from '@/server/services/career-service';
import { toActionResult } from '@/server/services/result';
import type {
  CreateCareerInput,
  StartNextSeasonInput,
  UpdateCareerInput,
} from '@/lib/validation';

export async function createCareerAction(input: CreateCareerInput) {
  const result = await toActionResult(() => createCareer(getDb(), input));
  if (result.ok) revalidatePath('/');
  return result;
}

export async function updateCareerAction(input: UpdateCareerInput) {
  const result = await toActionResult(() => updateCareer(getDb(), input));
  if (result.ok) revalidatePath(`/careers/${input.careerId}`, 'layout');
  return result;
}

export async function archiveCareerAction(careerId: string) {
  const result = await toActionResult(() => archiveCareer(getDb(), careerId));
  if (result.ok) revalidatePath('/');
  return result;
}

export async function startNextSeasonAction(input: StartNextSeasonInput) {
  const result = await toActionResult(() => startNextSeason(getDb(), input));
  if (result.ok) revalidatePath(`/careers/${input.careerId}`, 'layout');
  return result;
}

export async function updateSeasonBudgetAction(input: {
  careerId: string;
  seasonId: string;
  currentTransferBudget: number;
}) {
  const result = await toActionResult(() =>
    updateSeasonBudget(
      getDb(),
      input.careerId,
      input.seasonId,
      input.currentTransferBudget,
    ),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}`, 'layout');
  return result;
}
