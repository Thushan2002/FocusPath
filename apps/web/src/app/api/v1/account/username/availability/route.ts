import { UsernameSchema } from "@focuspath/shared";
import { ACCOUNT_LIMITS } from "@/config/rate-limits";
import { isUsernameAvailable } from "@/server/dal/account";
import { rateLimit, route } from "@/server/http";

/** `?u=` → `{ username, available, reason? }`. Invalid names answer 200 with a reason. */
export const GET = route(async ({ req, userId }) => {
  await rateLimit(userId, "account-username-check", ACCOUNT_LIMITS.usernameCheck);
  const parsed = UsernameSchema.safeParse(new URL(req.url).searchParams.get("u") ?? "");
  if (!parsed.success) {
    return { username: null, available: false, reason: parsed.error.issues[0]?.message ?? "Invalid username" };
  }
  return { username: parsed.data, available: await isUsernameAvailable(userId, parsed.data) };
});
