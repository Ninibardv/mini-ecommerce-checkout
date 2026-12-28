import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { ApiException } from './api.exception';

interface ErrorResponse {
  statusCode: number;
  code: string;
  message: string;
  details?: readonly object[];
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = toErrorResponse(exception);

    if (body.statusCode >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.stack : 'Unknown error',
      );
    }

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(body.statusCode)
      .json(body);
  }
}

function toErrorResponse(exception: unknown): ErrorResponse {
  if (exception instanceof ApiException) {
    return {
      statusCode: exception.getStatus(),
      code: exception.code,
      message: exception.message,
      details: exception.details,
    };
  }

  // Framework messages can repeat request input, so only the status is used.
  const statusCode = getStatusCode(exception);
  return {
    statusCode,
    code: HttpStatus[statusCode] ?? 'HTTP_ERROR',
    message: STATUS_CODES[statusCode] ?? 'Error',
  };
}

function getStatusCode(exception: unknown): number {
  // Covers HttpException and the errors thrown by the Express body parser.
  if (
    exception instanceof Error &&
    'status' in exception &&
    typeof exception.status === 'number' &&
    exception.status >= 400 &&
    exception.status < 600
  ) {
    return exception.status;
  }

  return HttpStatus.INTERNAL_SERVER_ERROR;
}
