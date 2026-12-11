import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { paths } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { getToday } from "@/server/dal/plan";
import { getActiveGoal } from "@/server/dal/profile";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await requireUser();
  const goal = await getActiveGoal(user.id);
  if (!goal?.activeRoadmapId) redirect(paths.roadmapGenerating());
  const today = await getToday(user.id, user.name);
  return <Dashboard initial={today} />;
}
