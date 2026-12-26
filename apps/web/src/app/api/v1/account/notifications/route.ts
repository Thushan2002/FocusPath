import { NotificationPrefsSchema } from "@focuspath/shared";
import { setNotificationPrefs } from "@/server/dal/account";
import { parseBody, route } from "@/server/http";

export const PATCH = route(async ({ req, userId }) => {
  return setNotificationPrefs(userId, await parseBody(req, NotificationPrefsSchema));
});
