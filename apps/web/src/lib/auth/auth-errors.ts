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
