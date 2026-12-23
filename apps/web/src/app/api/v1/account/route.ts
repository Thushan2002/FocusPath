import { getAccountOverview } from "@/server/dal/account";
import { route } from "@/server/http";

export const GET = route(async ({ userId }) => getAccountOverview(userId));
