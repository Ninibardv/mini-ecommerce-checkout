import { HttpException, HttpStatus } from '@nestjs/common';

export type ErrorCode = 'VALIDATION_ERROR';

export class ApiException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ErrorCode,
    message: string,
    readonly details?: readonly object[],
  ) {
    super(message, status);
  }
}
