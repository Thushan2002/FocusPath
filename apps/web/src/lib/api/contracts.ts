/**
 * Response types shared between the server (DAL) and the browser.
 *
 * Type-only re-exports: they are erased at compile time, so no server code reaches the client
 * bundle. Client components import view types from here — never from `@/lib/dal/*` directly —
 * which keeps this file the one seam between the two sides.
 */
export type { AccountOverview } from "@/server/dal/account";
export type { AssessmentView, ResultsView } from "@/server/dal/assessment";
export type { ExerciseView, HintsResult, SubmissionResult } from "@/server/dal/exercises";
export type { ExplanationResult } from "@/server/dal/explanations";
export type { SwitchCheck } from "@/server/dal/focus-guard";
export type { StreakHistory } from "@/server/dal/engagement";
export type { ComebackAction, TodayView } from "@/server/dal/plan";
export type { RecommendationView } from "@/server/dal/recommendations";
export type { RevisionView } from "@/server/dal/revisions";
export type { ConceptDetail, ConceptNode, ModuleNode, RoadmapView } from "@/server/dal/roadmap";
export type { TutorMessageView } from "@/server/dal/tutor";

export interface RoadmapStatus {
  id: string;
  status: "generating" | "ready" | "failed" | "superseded";
  error: string | null;
  goalId: string;
}

export interface Created {
  id: string;
}

export interface UsernameAvailability {
  username: string | null;
  available: boolean;
  reason?: string;
}
