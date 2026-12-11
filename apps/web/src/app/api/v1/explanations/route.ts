import { ExplanationInputSchema } from "@focuspath/shared";
import { AI_LIMITS } from "@/config/rate-limits";
import { submitExplanation } from "@/server/dal/explanations";
import { parseBody, rateLimit, route } from "@/server/http";

export const POST = route(async ({ req, userId }) => {
  const { conceptId, text } = await parseBody(req, ExplanationInputSchema);
  await rateLimit(userId, "explanation", AI_LIMITS.explanation);
  return submitExplanation(userId, conceptId, text);
});
