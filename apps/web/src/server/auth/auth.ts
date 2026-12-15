import "server-only";
import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { schema } from "@focuspath/db";
import { authIpHeaders, authTrustedProxies, env, googleEnabled } from "@/config/env";
import { paths } from "@/config/routes";
import { db } from "@/server/infra/db";
import { authLogger } from "@/server/logging";
import { sendMail } from "@/server/infra/mailer";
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
        await sendMail(
          user.email,
          "Reset your FocusPath password",
          `Hi ${user.name},\n\nReset your password here (valid for 1 hour):\n${url}\n\nIf you didn't ask for this, ignore this email.`,
          `<p>Hi ${escapeHtml(user.name)},</p><p><a href="${url}">Reset your password</a> (valid for 1 hour).</p><p>If you didn't ask for this, ignore this email.</p>`,
        );
      },
      // Someone tried to register an address that already has an account. The response
      // they see is the same as a new sign-up; the real owner gets a heads-up instead.
      onExistingUserSignUp: async ({ user }) => {
        const login = `${env().APP_URL}${paths.login}`;
        const reset = `${env().APP_URL}${paths.forgotPassword}`;
        await sendMail(
          user.email,
          "You already have a FocusPath account",
          `Hi ${user.name},\n\nSomeone (hopefully you) tried to create a FocusPath account with this email, but you already have one.\n\nLog in: ${login}\nForgot your password? ${reset}\n\nIf this wasn't you, you can ignore this email.`,
          `<p>Hi ${escapeHtml(user.name)},</p><p>Someone (hopefully you) tried to create a FocusPath account with this email, but you already have one.</p><p><a href="${login}">Log in</a> · <a href="${reset}">Reset your password</a></p><p>If this wasn't you, you can ignore this email.</p>`,
        );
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
        await sendMail(
          user.email,
          "Confirm your FocusPath email",
          `Hi ${user.name},\n\nConfirm your email to start using FocusPath (link valid for 24 hours):\n${url}\n\nIf you didn't create an account, ignore this email.`,
          `<p>Hi ${escapeHtml(user.name)},</p><p><a href="${url}">Confirm your email</a> to start using FocusPath (link valid for 24 hours).</p><p>If you didn't create an account, ignore this email.</p>`,
        );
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
      },
      customStorage: { consume: (key, rule) => consume(redis(), `auth:${key}`, rule) },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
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

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

type Auth = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __fpAuth?: Auth };

export function auth(): Auth {
  g.__fpAuth ??= createAuth();
  return g.__fpAuth;
}
