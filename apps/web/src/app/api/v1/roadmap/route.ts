import { notFound } from "@/lib/errors";
import { getRoadmapView } from "@/server/dal/roadmap";
import { route } from "@/server/http";

export const GET = route(async ({ userId }) => {
  const view = await getRoadmapView(userId);
  if (!view) throw notFound("No roadmap yet");
  return view;
});
