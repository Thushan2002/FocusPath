import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { paths } from "@/config/routes";
import { requireUser } from "@/server/auth/session";
import { getActiveGoal } from "@/server/dal/profile";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!(await getActiveGoal(user.id))) redirect(paths.onboarding);
  return <AppShell userName={user.name} username={user.username}>{children}</AppShell>;
}
