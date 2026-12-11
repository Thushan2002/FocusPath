import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getAssessment } from "@/server/dal/assessment";
import { loadByIdOr404 } from "@/server/pages/load-by-id";
import { QuizScreen } from "./quiz-screen";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({ params }: { params: Promise<{ assessmentId: string }> }) {
  const user = await requireUser();
  const { assessmentId } = await params;
  const quiz = await loadByIdOr404(assessmentId, (id) => getAssessment(user.id, id));
  if (quiz.attemptId) redirect(`/results/${quiz.attemptId}`);
  return <QuizScreen quiz={quiz} />;
}
