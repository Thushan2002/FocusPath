import { TaskPatchSchema } from "@focuspath/shared";
import { setTaskDone } from "@/server/dal/plan";
import { parseBody, route, uuidParam } from "@/server/http";

export const PATCH = route<{ id: string }>(async ({ req, userId, params }) => {
  const { done } = await parseBody(req, TaskPatchSchema);
  return setTaskDone(userId, uuidParam(params.id), done);
});
