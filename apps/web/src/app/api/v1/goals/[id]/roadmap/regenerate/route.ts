import { AI_LIMITS } from "@/config/rate-limits";
import { startRoadmapRegeneration } from "@/server/dal/profile";
import { rateLimit, route, uuidParam } from "@/server/http";
import { enqueueRoadmapGeneration } from "@/server/infra/queue";

export const POST = route<{ id: string }>(async ({ userId, params }) => {
  await rateLimit(userId, "roadmap", AI_LIMITS.roadmap);
  const { roadmapId } = await startRoadmapRegeneration(userId, uuidParam(params.id));
  await enqueueRoadmapGeneration(roadmapId);
  return { roadmapId, status: "generating" };
});
