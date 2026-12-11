import { AppError } from "./app-error";
import { ERROR_MESSAGES } from "./error-messages";

/** Factories for the `AppError`s the DAL and route handlers throw. */
export const badRequest = (msg: string) => new AppError(400, msg);
export const unauthorized = (msg: string = ERROR_MESSAGES.notSignedIn) => new AppError(401, msg);
export const forbidden = (msg = "You don't have access to this.") => new AppError(403, msg);
export const notFound = (what = "Not found") => new AppError(404, what);
export const conflict = (msg: string) => new AppError(409, msg);
export const tooManyRequests = (retryAfter: number | null) =>
  new AppError(429, ERROR_MESSAGES.rateLimited, { retryAfter });
