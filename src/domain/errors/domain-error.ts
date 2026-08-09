import type { FieldErrors } from '@/domain/model/value-types';

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string) {
    super('NOT_FOUND', `${entity} was not found.`);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, fieldErrors?: FieldErrors) {
    super('CONFLICT', message, fieldErrors);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, fieldErrors?: FieldErrors) {
    super('VALIDATION_ERROR', message, fieldErrors);
  }
}
