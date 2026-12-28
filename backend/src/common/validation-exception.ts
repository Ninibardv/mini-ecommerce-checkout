import { HttpStatus, ValidationError } from '@nestjs/common';
import { ApiException } from './api.exception';

interface FieldError {
  field: string;
  messages: string[];
}

export function createValidationException(
  errors: ValidationError[],
): ApiException {
  return new ApiException(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR',
    'Request validation failed',
    flattenErrors(errors),
  );
}

function flattenErrors(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent + error.property;
    const messages = Object.values(error.constraints ?? {});

    return [
      ...(messages.length > 0 ? [{ field, messages }] : []),
      ...flattenErrors(error.children ?? [], `${field}.`),
    ];
  });
}
