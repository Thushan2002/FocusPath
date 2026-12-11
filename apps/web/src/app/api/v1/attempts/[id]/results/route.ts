import { getResults } from "@/server/dal/assessment";
import { route, uuidParam } from "@/server/http";

export const GET = route<{ id: string }>(async ({ userId, params }) => getResults(userId, uuidParam(params.id)));
