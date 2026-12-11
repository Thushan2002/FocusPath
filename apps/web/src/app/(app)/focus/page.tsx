import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { todayFocusConceptId } from "@/server/dal/roadmap";

/** "Focus" in the sidebar opens today's focus, or the roadmap to pick one. */
export default async function FocusIndex() {
  const user = await requireUser();
  const id = await todayFocusConceptId(user.id);
  redirect(id ? `/focus/${id}` : "/roadmap");
}
