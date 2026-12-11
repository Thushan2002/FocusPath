/** User-facing error copy, shared by the server (responses) and the client (UI fallbacks). */
export const ERROR_MESSAGES = {
  generic: "Something went wrong",
  notSignedIn: "Not signed in",
  invalidRequest: "Invalid request",
  invalidJson: "Body must be JSON",
  rateLimited: "You're going a bit fast — try again shortly.",
  network: "Can't reach FocusPath — check your connection and try again.",
  timeout: "The request took too long. Please try again.",
  aiUnavailable: "The AI tutor is unavailable right now. Please try again in a moment.",
} as const;

/** Best-effort, user-safe message for any thrown value. */
export function getErrorMessage(err: unknown, fallback: string = ERROR_MESSAGES.generic): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return fallback;
}
