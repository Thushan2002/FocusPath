import { ACCOUNT_LIMITS } from "@/config/rate-limits";
import { exportUserData } from "@/server/dal/account";
import { rateLimit, route } from "@/server/http";

/** Data-portability download (GDPR Art. 20): everything we hold about the caller, as JSON. */
export const GET = route(async ({ userId }) => {
  await rateLimit(userId, "account-export", ACCOUNT_LIMITS.export);
  const data = await exportUserData(userId);
  const day = data.exportedAt.slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="focuspath-export-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
