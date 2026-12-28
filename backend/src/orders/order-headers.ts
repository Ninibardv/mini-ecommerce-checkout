import { HttpStatus } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ApiException } from '../common/api.exception';
import { isAccessToken } from './access-token';

export function parseIdempotencyKey(value: string | undefined): string {
  if (!value || !isUUID(value)) {
    throw invalidHeader('Idempotency-Key', 'must be a UUID');
  }
  return value.toLowerCase();
}

export function parseNewAccessToken(value: string | undefined): string {
  if (!value || !isAccessToken(value)) {
    throw invalidHeader('X-Order-Token', 'must be 32 bytes in base64url');
  }
  return value;
}

function invalidHeader(field: string, rule: string): ApiException {
  return new ApiException(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_ERROR',
    'Request validation failed',
    [{ field, messages: [`${field} ${rule}`] }],
  );
}
