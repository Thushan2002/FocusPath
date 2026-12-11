import { AI_LIMITS } from "@/config/rate-limits";
import { listExercises } from "@/server/dal/exercises";
import { rateLimit, route, uuidParam } from "@/server/http";

export const GET = route<{ id: string }>(async ({ userId, params }) => {
  await rateLimit(userId, "generate", AI_LIMITS.generate);
  return { exercises: await listExercises(userId, uuidParam(params.id)) };
});
