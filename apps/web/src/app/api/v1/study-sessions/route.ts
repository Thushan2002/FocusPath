import { StudySessionStartSchema } from "@focuspath/shared";
import { startStudySession } from "@/server/dal/plan";
import { parseBody, route } from "@/server/http";

export const POST = route(async ({ req, userId }) => {
  const { conceptId } = await parseBody(req, StudySessionStartSchema);
  return startStudySession(userId, conceptId);
});
