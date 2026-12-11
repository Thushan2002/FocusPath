import { TutorMessageInputSchema } from "@focuspath/shared";
import { AI_LIMITS } from "@/config/rate-limits";
import { sendTutorMessage, tutorHistory } from "@/server/dal/tutor";
import { parseBody, rateLimit, route, uuidParam } from "@/server/http";

export const GET = route(async ({ req, userId }) => {
  const conceptId = uuidParam(new URL(req.url).searchParams.get("conceptId") ?? undefined);
  return { messages: await tutorHistory(userId, conceptId) };
});

export const POST = route(async ({ req, userId }) => {
  const input = await parseBody(req, TutorMessageInputSchema);
  await rateLimit(userId, "tutor", AI_LIMITS.tutor);
  return sendTutorMessage(userId, input);
});
