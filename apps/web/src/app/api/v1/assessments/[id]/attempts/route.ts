import { AttemptInputSchema } from "@focuspath/shared";
import { submitAttempt } from "@/server/dal/assessment";
import { parseBody, route, uuidParam } from "@/server/http";

export const POST = route<{ id: string }>(async ({ req, userId, params }) => {
  const { answers } = await parseBody(req, AttemptInputSchema);
  return submitAttempt(userId, uuidParam(params.id), answers);
});
