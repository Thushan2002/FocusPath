import { FocusEventInputSchema } from "@focuspath/shared";
import { recordFocusEvent } from "@/server/dal/focus-guard";
import { parseBody, route } from "@/server/http";

export const POST = route(async ({ req, userId }) => {
  const { conceptId, targetTopic, choice } = await parseBody(req, FocusEventInputSchema);
  return recordFocusEvent(userId, conceptId, targetTopic, choice);
});
