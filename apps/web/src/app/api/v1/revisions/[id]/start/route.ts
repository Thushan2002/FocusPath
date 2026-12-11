import { AI_LIMITS } from "@/config/rate-limits";
import { startRevision } from "@/server/dal/assessment";
import { rateLimit, route, uuidParam } from "@/server/http";

export const POST = route<{ id: string }>(async ({ userId, params }) => {
  await rateLimit(userId, "generate", AI_LIMITS.generate);
  return startRevision(userId, uuidParam(params.id));
});
