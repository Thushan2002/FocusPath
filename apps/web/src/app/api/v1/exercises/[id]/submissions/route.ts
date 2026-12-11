import { SubmissionInputSchema } from "@focuspath/shared";
import { submitExercise } from "@/server/dal/exercises";
import { parseBody, route, uuidParam } from "@/server/http";

export const POST = route<{ id: string }>(async ({ req, userId, params }) => {
  const { code, results } = await parseBody(req, SubmissionInputSchema);
  return submitExercise(userId, uuidParam(params.id), code, results);
});
