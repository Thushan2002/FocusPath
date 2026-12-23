import type {
  FocusChoice,
  OnboardingInput,
  ProfileUpdate,
  TestResult,
  TutorMode,
} from "@focuspath/shared";
import { api, keepAlive } from "./client";
import type {
  AccountOverview,
  AssessmentView,
  ConceptDetail,
  Created,
  ExerciseView,
  ExplanationResult,
  HintsResult,
  RoadmapStatus,
  RoadmapView,
  SubmissionResult,
  SwitchCheck,
  TodayView,
  TutorMessageView,
  UsernameAvailability,
} from "./contracts";

/**
 * Typed client for every /api/v1 endpoint, grouped by resource. Components call these instead of
 * building URLs, so a route change touches one file and every call site stays type-checked.
 */
export const endpoints = {
  today: {
    get: () => api.get<TodayView>("/today"),
  },
  tasks: {
    setDone: (taskId: string, done: boolean) => api.patch(`/tasks/${taskId}`, { done }),
  },
  focus: {
    set: (conceptId: string) => api.post<{ planId: string }>("/focus", { conceptId }),
  },
  roadmap: {
    get: () => api.get<RoadmapView>("/roadmap"),
    status: (roadmapId: string) => api.get<RoadmapStatus>(`/roadmaps/${roadmapId}/status`),
    regenerate: (goalId: string) =>
      api.post<{ roadmapId: string }>(`/goals/${goalId}/roadmap/regenerate`),
  },
  account: {
    get: () => api.get<AccountOverview>("/account"),
    changeUsername: (username: string) =>
      api.patch<AccountOverview>("/account/username", { username }),
    usernameAvailability: (u: string, signal?: AbortSignal) =>
      api.get<UsernameAvailability>("/account/username/availability", { params: { u }, signal }),
    setNotifications: (revisionReminders: boolean) =>
      api.patch<{ revisionReminders: boolean }>("/account/notifications", { revisionReminders }),
    setPassword: (newPassword: string) => api.post("/account/password", { newPassword }),
    /** Raw JSON download; the caller saves it as a file. */
    export: () => api.get<Blob>("/account/export", { responseType: "blob" }),
  },
  profile: {
    update: (patch: ProfileUpdate) => api.put("/profile", patch),
  },
  onboarding: {
    submit: (input: OnboardingInput) => api.post<{ roadmapId: string }>("/onboarding", input),
  },
  concepts: {
    get: (conceptId: string) => api.get<ConceptDetail>(`/concepts/${conceptId}`),
    exercises: (conceptId: string) =>
      api
        .get<{ exercises: ExerciseView[] }>(`/concepts/${conceptId}/exercises`)
        .then((r) => r.exercises),
    createQuiz: (conceptId: string) => api.post<Created>(`/concepts/${conceptId}/assessments`),
  },
  exercises: {
    submit: (exerciseId: string, code: string, results: TestResult[]) =>
      api.post<SubmissionResult>(`/exercises/${exerciseId}/submissions`, { code, results }),
    hint: (exerciseId: string, currentCode: string, lastError: string | null) =>
      api.post<HintsResult>(`/exercises/${exerciseId}/hints`, { currentCode, lastError }),
  },
  assessments: {
    get: (assessmentId: string) => api.get<AssessmentView>(`/assessments/${assessmentId}`),
    submit: (assessmentId: string, answers: Record<string, number>) =>
      api.post<{ attemptId: string }>(`/assessments/${assessmentId}/attempts`, { answers }),
  },
  revisions: {
    start: (revisionId: string) => api.post<Created>(`/revisions/${revisionId}/start`),
  },
  explanations: {
    submit: (conceptId: string, text: string) =>
      api.post<ExplanationResult>("/explanations", { conceptId, text }),
  },
  tutor: {
    history: (conceptId: string) =>
      api
        .get<{ messages: TutorMessageView[] }>("/tutor/messages", { params: { conceptId } })
        .then((r) => r.messages),
    send: (input: {
      conceptId: string;
      exerciseId: string | null;
      message: string;
      mode: TutorMode;
    }) => api.post<TutorMessageView>("/tutor/messages", input),
  },
  focusGuard: {
    check: (conceptId: string, targetTopic: string) =>
      api.post<SwitchCheck>("/focus-events/check", { conceptId, targetTopic }),
    record: (conceptId: string, targetTopic: string, choice: FocusChoice) =>
      api.post("/focus-events", { conceptId, targetTopic, choice }),
  },
  studySessions: {
    start: (conceptId: string) => api.post<Created>("/study-sessions", { conceptId }),
    /** `keepalive` so the final sync survives page unload. */
    update: (sessionId: string, activeSeconds: number, ended: boolean) =>
      api.patch(`/study-sessions/${sessionId}`, { activeSeconds, ended }, keepAlive),
  },
} as const;
