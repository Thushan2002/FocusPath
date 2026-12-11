import { StudySessionUpdateSchema } from "@focuspath/shared";
import { updateStudySession } from "@/server/dal/plan";
import { parseBody, route, uuidParam } from "@/server/http";

export const PATCH = route<{ id: string }>(async ({ req, userId, params }) => {
  const { activeSeconds, ended } = await parseBody(req, StudySessionUpdateSchema);
  return updateStudySession(userId, uuidParam(params.id), activeSeconds, ended);
});
