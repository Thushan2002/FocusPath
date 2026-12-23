import { UsernameUpdateSchema } from "@focuspath/shared";
import { ACCOUNT_LIMITS } from "@/config/rate-limits";
import { changeUsername } from "@/server/dal/account";
import { parseBody, rateLimit, route } from "@/server/http";

export const PATCH = route(async ({ req, userId }) => {
  await rateLimit(userId, "account-username", ACCOUNT_LIMITS.username);
  const { username } = await parseBody(req, UsernameUpdateSchema);
  return changeUsername(userId, username);
});
