import type { Rule } from "@/server/infra/rate-limiter";

/** Per-user limits for AI-backed routes (window in seconds). */
export const AI_LIMITS = {
  roadmap: { window: 3600, max: 5 },
  generate: { window: 600, max: 20 },
  tutor: { window: 60, max: 12 },
  hint: { window: 60, max: 10 },
  explanation: { window: 300, max: 10 },
} satisfies Record<string, Rule>;

/** Per-user limits for account-settings routes. */
export const ACCOUNT_LIMITS = {
  username: { window: 3600, max: 5 },
  usernameCheck: { window: 60, max: 30 },
  setPassword: { window: 3600, max: 5 },
  export: { window: 86_400, max: 3 },
} satisfies Record<string, Rule>;
