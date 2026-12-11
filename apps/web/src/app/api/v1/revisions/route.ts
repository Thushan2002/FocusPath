import { listRevisions } from "@/server/dal/revisions";
import { route } from "@/server/http";

export const GET = route(async ({ userId }) => ({ revisions: await listRevisions(userId) }));
