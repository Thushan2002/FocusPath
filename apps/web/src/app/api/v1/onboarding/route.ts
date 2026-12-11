import { OnboardingInputSchema } from "@focuspath/shared";
import { AI_LIMITS } from "@/config/rate-limits";
import { completeOnboarding } from "@/server/dal/profile";
import { parseBody, rateLimit, route } from "@/server/http";
import { enqueueRoadmapGeneration } from "@/server/infra/queue";

export const POST = route(async ({ req, userId }) => {
  const input = await parseBody(req, OnboardingInputSchema);
  await rateLimit(userId, "roadmap", AI_LIMITS.roadmap);
  const result = await completeOnboarding(userId, input);
  await enqueueRoadmapGeneration(result.roadmapId);
  return { ...result, status: "generating" };
});
