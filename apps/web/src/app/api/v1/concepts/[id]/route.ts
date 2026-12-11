import { getConceptDetail } from "@/server/dal/roadmap";
import { route, uuidParam } from "@/server/http";

export const GET = route<{ id: string }>(async ({ userId, params }) => getConceptDetail(userId, uuidParam(params.id)));
