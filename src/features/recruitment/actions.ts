'use server';

import { revalidatePath } from 'next/cache';
import type {
  CreateRecruitmentTargetInput,
  MarkTargetSignedInput,
  UpdateRecruitmentTargetInput,
} from '@/lib/validation';
import { getDb } from '@/server/db/client';
import {
  createRecruitmentTarget,
  markTargetSigned,
  updateRecruitmentTarget,
} from '@/server/services/recruitment-service';
import { toActionResult } from '@/server/services/result';

export async function createRecruitmentTargetAction(
  input: CreateRecruitmentTargetInput,
) {
  const result = await toActionResult(() =>
    createRecruitmentTarget(getDb(), input),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}/recruitment`);
  return result;
}

export async function updateRecruitmentTargetAction(
  input: UpdateRecruitmentTargetInput,
) {
  const result = await toActionResult(() =>
    updateRecruitmentTarget(getDb(), input),
  );
  if (result.ok) revalidatePath(`/careers/${input.careerId}/recruitment`);
  return result;
}

export async function markTargetSignedAction(input: MarkTargetSignedInput) {
  const result = await toActionResult(() => markTargetSigned(getDb(), input));
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/recruitment`);
    revalidatePath(`/careers/${input.careerId}/transfers`);
    revalidatePath(`/careers/${input.careerId}/squad`);
  }
  return result;
}
