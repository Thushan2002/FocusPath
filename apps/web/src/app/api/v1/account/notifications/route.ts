import { NotificationPrefsSchema } from "@focuspath/shared";
import { setRevisionReminders } from "@/server/dal/account";
import { parseBody, route } from "@/server/http";

export const PATCH = route(async ({ req, userId }) => {
  const { revisionReminders } = await parseBody(req, NotificationPrefsSchema);
  return setRevisionReminders(userId, revisionReminders);
});
