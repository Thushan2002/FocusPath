import { HintInputSchema } from "@focuspath/shared";
import { AI_LIMITS } from "@/config/rate-limits";
import { requestHint } from "@/server/dal/exercises";
import { parseBody, rateLimit, route, uuidParam } from "@/server/http";

export const POST = route<{ id: string }>(async ({ req, userId, params }) => {
  const { currentCode, lastError } = await parseBody(req, HintInputSchema);
  await rateLimit(userId, "hint", AI_LIMITS.hint);
  return requestHint(userId, uuidParam(params.id), currentCode, lastError);
});
