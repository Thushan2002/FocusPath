import { getToday } from "@/server/dal/plan";
import { route } from "@/server/http";

export const GET = route(async ({ user }) => getToday(user.id, user.name));
