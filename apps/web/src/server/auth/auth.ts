import "server-only";
import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { and, eq } from "drizzle-orm";
import { accounts, schema } from "@focuspath/db";
import { authIpHeaders, authTrustedProxies, env, googleEnabled } from "@/config/env";
import { paths } from "@/config/routes";
import { db } from "@/server/infra/db";
import { authLogger } from "@/server/logging";
import { sendMail } from "@/server/infra/mailer";
import { emails, type Email } from "./emails";
import { consume, type Rule } from "@/server/infra/rate-limiter";
import { redis } from "@/server/infra/redis";

/**
 * Per-email limits, on top of Better Auth's per-IP limits. IP headers can be spoofed when
 * the app isn't behind a proxy that overwrites them; these can't. Keyed by a hash of the
 * address so no email lands in Redis.
 */
const EMAIL_RULES: Record<string, Rule> = {
  "/sign-in/email": { window: 15 * 60, max: 10 },
  "/sign-up/email": { window: 60 * 60, max: 5 },
  "/request-password-reset": { window: 60 * 60, max: 3 },
  "/send-verification-email": { window: 60 * 60, max: 3 },
};

function createAuth() {
  const trustedProxies = authTrustedProxies();
  return betterAuth({
    baseURL: env().APP_URL,
    secret: env().BETTER_AUTH_SECRET,
    database: drizzleAdapter(db(), {
      provider: "pg",
      usePlural: true,
      schema: {
        users: schema.users,
        sessions: schema.sessions,
        accounts: schema.accounts,
        verifications: schema.verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // A verified email is what lets Better Auth link "Continue with Google" to a password
      // account. It also makes sign-up answer the same way whether or not the email exists.
      requireEmailVerification: true,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        await send(user.email, emails.resetPassword(user.name, url));
      },
      // Someone tried to register an address that already has an account. The response
      // they see is the same as a new sign-up; the real owner gets a heads-up instead.
      onExistingUserSignUp: async ({ user }) => {
        await send(user.email, emails.existingAccount(user.name));
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      // Unverified users who try to log in get a fresh link (accounts created before
      // verification was required, or anyone whose first link expired).
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => {
        await send(user.email, emails.verifyEmail(user.name, url));
      },
    },
    user: {
      // Ours, not Better Auth's: `input: false` keeps them out of /update-user, so the username
      // cooldown can only be bypassed by going through `changeUsername` (server/dal/account.ts).
      additionalFields: {
        username: { type: "string", required: false, input: false },
        usernameChangedAt: { type: "date", required: false, input: false },
        revisionReminders: { type: "boolean", required: false, input: false, defaultValue: true },
        streakReminders: { type: "boolean", required: false, input: false, defaultValue: true },
      },
      // The current address approves the change; Better Auth then sends a verification link to
      // the new address (via sendVerificationEmail). Existing addresses get the same response.
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
          await send(user.email, emails.confirmEmailChange(user.name, newEmail, url));
        },
      },
      deleteUser: {
        enabled: true,
        deleteTokenExpiresIn: 60 * 60,
        // Link to our confirmation page, not Better Auth's GET callback: opening a link (or a
        // mail scanner prefetching it) must never delete anything. The page POSTs the token.
        sendDeleteAccountVerification: async ({ user, token }) => {
          const url = `${env().APP_URL}${paths.deleteConfirm}?token=${encodeURIComponent(token)}`;
          await send(user.email, emails.confirmDeletion(user.name, url));
        },
        // Every user-owned table cascades from users.id, so this is the whole erasure.
        afterDelete: async (user) => {
          authLogger.info({ userId: user.id }, "account deleted");
          void send(user.email, emails.accountDeleted(user.name)).catch(() => {});
        },
      },
    },
    socialProviders: googleEnabled()
      ? { google: { clientId: env().GOOGLE_CLIENT_ID, clientSecret: env().GOOGLE_CLIENT_SECRET } }
      : {},
    // OAuth failures that happen before Better Auth knows the caller's errorCallbackURL
    // (e.g. a lost state cookie) land on the login page instead of the bare /api/auth/error.
    onAPIError: { errorURL: `${env().APP_URL}${paths.login}` },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // Sensitive actions without a password (account deletion for Google-only users, setting a
      // first password) need a session created within this window.
      freshAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: process.env.DISABLE_RATE_LIMIT !== "1",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/reset-password": { window: 300, max: 5 },
        "/change-password": { window: 15 * 60, max: 5 },
        "/change-email": { window: 60 * 60, max: 3 },
        "/delete-user": { window: 60 * 60, max: 3 },
      },
      customStorage: { consume: (key, rule) => consume(redis(), `auth:${key}`, rule) },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/delete-user") return requirePasswordToDelete(ctx);
        const rule = EMAIL_RULES[ctx.path];
        if (!rule || process.env.DISABLE_RATE_LIMIT === "1") return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email !== "string" || !email.trim()) return;
        const digest = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
        const { allowed } = await consume(redis(), `auth-email:${ctx.path}:${digest}`, rule);
        if (!allowed) {
          throw new APIError("TOO_MANY_REQUESTS", {
            code: "TOO_MANY_REQUESTS",
            message: "Too many requests. Please try again later.",
          });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        // Security notice on a successful password change (failures leave an APIError here).
        if (ctx.path !== "/change-password" || ctx.context.returned instanceof Error) return;
        const user = ctx.context.session?.user;
        if (user) void send(user.email, emails.passwordChanged(user.name)).catch(() => {});
      }),
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: authIpHeaders(),
        ...(trustedProxies.length ? { trustedProxies } : {}),
      },
      // Send mail (reset, verification, existing-account notices) off the response path:
      // awaiting it made responses for real accounts measurably slower, and an SMTP failure
      // turned into an error only for real accounts. sendMail logs its own failures.
      backgroundTasks: { handler: (promise) => void promise },
    },
    // Route Better Auth's internal logs through pino instead of its console logger.
    logger: {
      level: process.env.NODE_ENV === "production" ? "warn" : "info",
      log: (level, message, ...args) => {
        const data = args.length ? { args } : {};
        if (level === "error") authLogger.error(data, message);
        else if (level === "warn") authLogger.warn(data, message);
        else if (level === "debug") authLogger.debug(data, message);
        else authLogger.info(data, message);
      },
    },
    plugins: [nextCookies()],
  });
}

function send(to: string, { subject, text, html }: Email) {
  return sendMail(to, subject, text, html);
}

/**
 * Better Auth lets anyone with a session request deletion. Password accounts must also prove
 * the password on the first step; the emailed token is the second factor for everyone.
 */
async function requirePasswordToDelete(ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0]) {
  const body = (ctx.body ?? {}) as { password?: unknown; token?: unknown };
  if (typeof body.token === "string" || (typeof body.password === "string" && body.password)) return;
  const session = await getSessionFromCtx(ctx);
  if (!session) return; // the endpoint itself answers 401
  const [credential] = await db()
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, session.user.id), eq(accounts.providerId, "credential")))
    .limit(1);
  if (credential) {
    throw new APIError("BAD_REQUEST", { code: "PASSWORD_REQUIRED", message: "Enter your password to continue." });
  }
}

type Auth = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __fpAuth?: { auth: Auth; db: ReturnType<typeof db> } };

/** One instance per process, rebuilt if `db()` was (a dev hot reload changed the schema). */
export function auth(): Auth {
  if (g.__fpAuth?.db !== db()) g.__fpAuth = { auth: createAuth(), db: db() };
  return g.__fpAuth.auth;
}
