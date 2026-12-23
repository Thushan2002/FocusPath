/**
 * User-facing text for the `?error=` codes Better Auth appends when it redirects back to
 * the app: OAuth callback failures and email-verification link failures.
 */
export function authRedirectErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "account_not_linked":
      return "This email already has a FocusPath account with a password. Log in with your password and confirm your email (we send a link if you haven't yet); after that, Continue with Google works too.";
    case "access_denied":
      return "Google sign-in was cancelled.";
    case "email_not_found":
      return "Google didn't share an email address, so we couldn't sign you in.";
    case "TOKEN_EXPIRED":
    case "INVALID_TOKEN":
    case "USER_NOT_FOUND":
    case "INVALID_USER":
      return "That confirmation link is invalid or has expired. Log in to get a new one.";
    default:
      return "Sign-in didn't work. Please try again.";
  }
}

/**
 * User-facing text for an error returned by an `authClient` call (change password/email,
 * delete account, update name). Falls back to Better Auth's own message, then a generic one.
 */
export function authActionErrorMessage(error: { code?: string; message?: string; status?: number } | null | undefined): string {
  if (!error) return "Something went wrong. Please try again.";
  if (error.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  switch (error.code) {
    case "INVALID_PASSWORD":
      return "That password isn't right.";
    case "PASSWORD_REQUIRED":
      return "Enter your password to continue.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters.";
    case "PASSWORD_TOO_LONG":
      return "Use at most 128 characters.";
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
      return "Your account doesn't have a password yet. Set one first.";
    case "SESSION_EXPIRED":
      return "For your security, log out and sign in again, then retry.";
    case "INVALID_TOKEN":
    case "TOKEN_EXPIRED":
      return "This link is invalid or has expired. Start again from Settings.";
    case "FAILED_TO_GET_USER_INFO":
      return "Log in with the account you want to delete, then open the link again.";
    default:
      return error.message || "Something went wrong. Please try again.";
  }
}
