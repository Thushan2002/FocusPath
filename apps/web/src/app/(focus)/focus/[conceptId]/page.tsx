import type { Metadata } from "next";
import { requireUser } from "@/server/auth/session";
import { getConceptDetail } from "@/server/dal/roadmap";
import { loadByIdOr404 } from "@/server/pages/load-by-id";
import { FocusScreen } from "./focus-screen";

export const metadata: Metadata = { title: "Focus mode" };

export default async function FocusPage({ params }: { params: Promise<{ conceptId: string }> }) {
  const user = await requireUser();
  const { conceptId } = await params;
  const concept = await loadByIdOr404(conceptId, (id) => getConceptDetail(user.id, id));
  return <FocusScreen concept={concept} />;
}
