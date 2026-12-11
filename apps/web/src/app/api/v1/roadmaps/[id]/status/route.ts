import { getRoadmapStatus } from "@/server/dal/profile";
import { route, uuidParam } from "@/server/http";

export const GET = route<{ id: string }>(async ({ userId, params }) => getRoadmapStatus(userId, uuidParam(params.id)));
