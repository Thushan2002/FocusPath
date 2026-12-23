import "server-only";
import { env } from "@/config/env";
import { paths } from "@/config/routes";

/**
 * Transactional email templates for the auth/account flows. Each builder returns plain-text and
 * HTML bodies; every user-controlled value is HTML-escaped. Kept separate from the Better Auth
 * config so `auth.ts` stays about wiring.
 */
export interface Email {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const appUrl = (path: string) => `${env().APP_URL}${path}`;

function email(subject: string, name: string, paragraphs: { text: string; html: string }[]): Email {
  return {
    subject,
    text: [`Hi ${name},`, ...paragraphs.map((p) => p.text)].join("\n\n") + "\n",
    html: [`<p>Hi ${escapeHtml(name)},</p>`, ...paragraphs.map((p) => `<p>${p.html}</p>`)].join(""),
  };
}

const ignore = (what: string) => ({ text: `If ${what}, ignore this email.`, html: `If ${what}, ignore this email.` });
const plain = (s: string) => ({ text: s, html: escapeHtml(s) });

export const emails = {
  resetPassword: (name: string, url: string) =>
    email("Reset your FocusPath password", name, [
      { text: `Reset your password here (valid for 1 hour):\n${url}`, html: `<a href="${url}">Reset your password</a> (valid for 1 hour).` },
      ignore("you didn't ask for this"),
    ]),

  existingAccount: (name: string) => {
    const login = appUrl(paths.login);
    const reset = appUrl(paths.forgotPassword);
    return email("You already have a FocusPath account", name, [
      plain("Someone (hopefully you) tried to create a FocusPath account with this email, but you already have one."),
      { text: `Log in: ${login}\nForgot your password? ${reset}`, html: `<a href="${login}">Log in</a> · <a href="${reset}">Reset your password</a>` },
      ignore("this wasn't you, you can"),
    ]);
  },

  verifyEmail: (name: string, url: string) =>
    email("Confirm your FocusPath email", name, [
      { text: `Confirm your email to start using FocusPath (link valid for 24 hours):\n${url}`, html: `<a href="${url}">Confirm your email</a> to start using FocusPath (link valid for 24 hours).` },
      ignore("you didn't create an account"),
    ]),

  /** Sent to the *current* address before an email change goes ahead. */
  confirmEmailChange: (name: string, newEmail: string, url: string) =>
    email("Confirm your FocusPath email change", name, [
      { text: `You asked to change your FocusPath email to ${newEmail}. Approve the change here (valid for 24 hours):\n${url}`, html: `You asked to change your FocusPath email to <strong>${escapeHtml(newEmail)}</strong>. <a href="${url}">Approve the change</a> (valid for 24 hours).` },
      { text: `If this wasn't you, don't click the link and change your password: ${appUrl(paths.settings)}`, html: `If this wasn't you, don't click the link and <a href="${appUrl(paths.settings)}">change your password</a>.` },
    ]),

  passwordChanged: (name: string) =>
    email("Your FocusPath password was changed", name, [
      plain("The password for your FocusPath account was just changed, and other devices were signed out."),
      { text: `If this wasn't you, reset your password now: ${appUrl(paths.forgotPassword)}`, html: `If this wasn't you, <a href="${appUrl(paths.forgotPassword)}">reset your password now</a>.` },
    ]),

  confirmDeletion: (name: string, url: string) =>
    email("Confirm deleting your FocusPath account", name, [
      { text: `You asked to delete your FocusPath account. Open this link to confirm (valid for 1 hour):\n${url}`, html: `You asked to delete your FocusPath account. <a href="${url}">Open this link to confirm</a> (valid for 1 hour).` },
      plain("Deleting your account permanently erases your roadmap, progress, submissions and tutor history. This can't be undone."),
      ignore("you didn't ask for this, your account is safe and you can"),
    ]),

  accountDeleted: (name: string) =>
    email("Your FocusPath account has been deleted", name, [
      plain("Your FocusPath account and all of its data have been permanently deleted."),
      plain("Thanks for learning with us. You're welcome back any time."),
    ]),
};
