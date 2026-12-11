import { redirect } from "next/navigation";
import { paths } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { latestRoadmapFor } from "@/server/dal/profile";
import { GeneratingView } from "./generating-view";

export default async function GeneratingPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireUser();
  const { id } = await searchParams;
  const roadmapId = id ?? (await latestRoadmapFor(user.id))?.id;
  if (!roadmapId) redirect(paths.onboarding);
  return <GeneratingView roadmapId={roadmapId} />;
}
