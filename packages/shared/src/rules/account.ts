/** Account rules shared by the web app's API and settings UI. */

/** A username can be changed once per this many days (the first pick starts the clock). */
export const USERNAME_COOLDOWN_DAYS = 90;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;

/**
 * Lowercase letters, digits and underscores; starts and ends with a letter or digit.
 * Applied after normalisation (trim + lowercase).
 */
export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9_]{1,18}[a-z0-9])$/;

/** Handles that could be mistaken for staff, the product or app routes. */
export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "focuspath",
  "help",
  "login",
  "logout",
  "me",
  "moderator",
  "null",
  "onboarding",
  "root",
  "settings",
  "signup",
  "staff",
  "support",
  "system",
  "undefined",
]);

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/** When the user may next change their username, or null if they may change it now. */
export function nextUsernameChangeAt(changedAt: Date | null, now = new Date()): Date | null {
  if (!changedAt) return null;
  const next = new Date(changedAt.getTime() + USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000);
  return next > now ? next : null;
}

/** True for an IANA timezone the runtime understands (e.g. "Europe/London", "UTC"). */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
