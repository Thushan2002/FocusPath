import type { Metadata } from "next";
import { requireUser } from "@/server/auth/session";
import { getResults } from "@/server/dal/assessment";
import { loadByIdOr404 } from "@/server/pages/load-by-id";
import { ResultsScreen } from "./results-screen";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await requireUser();
  const { attemptId } = await params;
  const results = await loadByIdOr404(attemptId, (id) => getResults(user.id, id));
  return <ResultsScreen r={results} />;
}
