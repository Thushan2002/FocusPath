/**
 * Base class for expected, user-facing application errors.
 *
 * Carries an HTTP-compatible status so the transport layer (`@/server/http`) can map it to a
 * response, but has no dependency on Next.js, auth or any transport — the DAL can throw it from
 * anywhere (route handlers, server components, scripts, tests).
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly extra?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
