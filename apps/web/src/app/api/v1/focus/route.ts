import { SetFocusInputSchema } from "@focuspath/shared";
import { setTodayFocus } from "@/server/dal/plan";
import { parseBody, route } from "@/server/http";

export const POST = route(async ({ req, userId }) => {
  const { conceptId } = await parseBody(req, SetFocusInputSchema);
  return setTodayFocus(userId, conceptId);
});
