import { SwitchCheckInputSchema } from "@focuspath/shared";
import { checkSwitch } from "@/server/dal/focus-guard";
import { parseBody, route } from "@/server/http";

export const POST = route(async ({ req, userId }) => {
  const { conceptId, targetTopic } = await parseBody(req, SwitchCheckInputSchema);
  return checkSwitch(userId, conceptId, targetTopic);
});
