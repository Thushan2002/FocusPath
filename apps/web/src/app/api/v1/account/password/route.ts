import { SetPasswordSchema } from "@focuspath/shared";
import { ACCOUNT_LIMITS } from "@/config/rate-limits";
import { conflict, forbidden } from "@/lib/errors";
import { auth } from "@/server/auth/auth";
import { getAccountOverview } from "@/server/dal/account";
import { parseBody, rateLimit, route } from "@/server/http";

const FRESH_SESSION_MS = 24 * 60 * 60 * 1000;

/**
 * Adds an email+password login to an account that only has Google. Better Auth exposes
 * `setPassword` to the server only; we gate it on a recently created session since there is
 * no current password to check. Accounts that have one use /api/auth/change-password.
 */
export const POST = route(async ({ req, userId }) => {
  await rateLimit(userId, "account-set-password", ACCOUNT_LIMITS.setPassword);
  const { newPassword } = await parseBody(req, SetPasswordSchema);
  const session = await auth().api.getSession({ headers: req.headers });
  if (!session || Date.now() - new Date(session.session.createdAt).getTime() > FRESH_SESSION_MS) {
    throw forbidden("For your security, log out and sign in again before setting a password.");
  }
  if ((await getAccountOverview(userId)).hasPassword) throw conflict("You already have a password.");
  await auth().api.setPassword({ body: { newPassword }, headers: req.headers });
  return { ok: true };
});
