import { DomainError } from '@/domain/errors/domain-error';
import type { ActionResult } from '@/domain/model/value-types';
import { ZodError } from 'zod';

export async function toActionResult<T>(
  command: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await command() };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please review the highlighted fields.',
          fieldErrors: error.flatten().fieldErrors,
        },
      };
    }
    if (error instanceof DomainError) {
      return {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          fieldErrors: error.fieldErrors,
        },
      };
    }

    console.error('[CareerBuddy command failure]', error);
    return {
      ok: false,
      error: {
        code: 'UNEXPECTED_ERROR',
        message:
          'The change could not be saved. Check the database and try again.',
      },
    };
  }
}
