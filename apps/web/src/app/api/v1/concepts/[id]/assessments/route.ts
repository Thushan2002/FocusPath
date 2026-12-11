import { AI_LIMITS } from "@/config/rate-limits";
import { createAssessment } from "@/server/dal/assessment";
import { rateLimit, route, uuidParam } from "@/server/http";

export const POST = route<{ id: string }>(async ({ userId, params }) => {
  await rateLimit(userId, "generate", AI_LIMITS.generate);
  return createAssessment(userId, uuidParam(params.id));
});
