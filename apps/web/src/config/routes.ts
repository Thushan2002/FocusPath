/** In-app page paths. Use these instead of string templates so links stay consistent. */
export const paths = {
  home: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  today: "/today",
  roadmap: "/roadmap",
  focusHome: "/focus",
  progress: "/progress",
  onboarding: "/onboarding",
  settings: "/settings",
  /** Landing page of the account-deletion email; POSTs the token on an explicit click. */
  deleteConfirm: "/settings/delete/confirm",
  roadmapGenerating: (roadmapId?: string) =>
    roadmapId ? `/roadmap/generating?id=${roadmapId}` : "/roadmap/generating",
  focus: (conceptId: string) => `/focus/${conceptId}`,
  quiz: (assessmentId: string) => `/quiz/${assessmentId}`,
  results: (attemptId: string) => `/results/${attemptId}`,
} as const;

/** Pages reachable without a session (checked optimistically by `proxy.ts`). */
export const publicPaths = [paths.login, paths.signup, paths.forgotPassword, paths.resetPassword];
