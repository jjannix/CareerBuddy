'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/server/db/client';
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
  const result = await toActionResult(() => createCareer(db, input));
  if (result.ok) revalidatePath('/');
  return result;
}

export async function updateCareerAction(input: UpdateCareerInput) {
  const result = await toActionResult(() => updateCareer(db, input));
  if (result.ok) revalidatePath(`/careers/${input.careerId}`, 'layout');
  return result;
}

export async function archiveCareerAction(careerId: string) {
  const result = await toActionResult(() => archiveCareer(db, careerId));
  if (result.ok) revalidatePath('/');
  return result;
}

export async function startNextSeasonAction(input: StartNextSeasonInput) {
  const result = await toActionResult(() => startNextSeason(db, input));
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
      db,
      input.careerId,
      input.seasonId,
      input.currentTransferBudget,
    ),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}`, 'layout');
  return result;
}
