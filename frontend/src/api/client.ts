import { isRecord } from '../lib/validation';

// Longer than the slowest database transaction the backend allows.
const TIMEOUT_MS = 20_000;

// An error response written by the backend. Any other failure, such as a lost
// connection, says nothing about whether the request was processed.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`Request failed with ${status} ${code}`);
  }
}

export function getJson<T>(
  path: string,
  headers?: Record<string, string>,
): Promise<T> {
  return requestJson(path, { headers });
}

export function postJson<T>(
  path: string,
  headers: Record<string, string>,
  body?: object,
): Promise<T> {
  return requestJson(path, {
    method: 'POST',
    headers: body
      ? { ...headers, 'Content-Type': 'application/json' }
      : headers,
    body: body && JSON.stringify(body),
  });
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw await toError(response);
  }

  // The backend is part of this project, so its response type is trusted.
  return (await response.json()) as T;
}

async function toError(response: Response): Promise<Error> {
  const body: unknown = await response.json().catch(() => null);

  return isRecord(body) && typeof body.code === 'string'
    ? new ApiError(response.status, body.code)
    : new Error(`Request failed with status ${response.status}`);
}
