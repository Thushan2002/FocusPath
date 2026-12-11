import { getAssessment } from "@/server/dal/assessment";
import { route, uuidParam } from "@/server/http";

export const GET = route<{ id: string }>(async ({ userId, params }) => getAssessment(userId, uuidParam(params.id)));
