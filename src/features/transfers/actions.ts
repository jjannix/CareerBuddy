'use server';

import { revalidatePath } from 'next/cache';
import type {
  CreateTransferInput,
  UpdateTransferInput,
} from '@/lib/validation';
import { getDb } from '@/server/db/client';
import {
  createTransfer,
  updateTransfer,
} from '@/server/services/transfer-service';
import { toActionResult } from '@/server/services/result';

export async function createTransferAction(input: CreateTransferInput) {
  const result = await toActionResult(() => createTransfer(getDb(), input));
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/transfers`);
    revalidatePath(`/careers/${input.careerId}/squad`);
    revalidatePath(`/careers/${input.careerId}/overview`);
  }
  return result;
}

export async function updateTransferAction(input: UpdateTransferInput) {
  const result = await toActionResult(() => updateTransfer(getDb(), input));
  if (result.ok) {
    revalidatePath(`/careers/${input.careerId}/transfers`);
    revalidatePath(`/careers/${input.careerId}/overview`);
  }
  return result;
}
