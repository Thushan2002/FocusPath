import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { paths } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { getRoadmapView } from "@/server/dal/roadmap";
import { RoadmapScreen } from "./roadmap-screen";

export const metadata: Metadata = { title: "Roadmap" };

export default async function RoadmapPage() {
  const user = await requireUser();
  const view = await getRoadmapView(user.id);
  if (!view) redirect(paths.roadmapGenerating());
  return <RoadmapScreen initial={view} />;
}
