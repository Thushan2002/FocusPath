/**
 * Error raised by the browser API client (`@/lib/api`) when an `/api/v1` call fails.
 * `status` is the HTTP status; `message` is the server's user-safe `error` field.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}
