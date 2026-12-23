import { expect, type Page } from "@playwright/test";

const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";

/** Polls Mailpit for the newest email to `email` with `subject` and returns the first link matching `pattern`. */
export async function mailLink(page: Page, email: string, subject: string, pattern: RegExp): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const search = await page.request.get(`${MAILPIT_URL}/api/v1/search`, {
          params: { query: `to:"${email}" subject:"${subject}"` },
        });
        const { messages } = (await search.json()) as { messages: { ID: string }[] };
        const first = messages[0];
        if (!first) return undefined;
        const msg = await page.request.get(`${MAILPIT_URL}/api/v1/message/${first.ID}`);
        const { Text } = (await msg.json()) as { Text: string };
        link = Text.match(pattern)?.[0];
        return link;
      },
      { message: `"${subject}" email for ${email}`, timeout: 15_000 },
    )
    .toBeTruthy();
  return link!;
}

/**
 * Opens the email-confirmation link sent to `email` (read from Mailpit, which docker-compose
 * runs in dev). The link signs the user in and continues to onboarding.
 */
export async function confirmEmail(page: Page, email: string) {
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await page.goto(await mailLink(page, email, "Confirm your FocusPath email", /https?:\/\/\S+\/verify-email\?\S+/));
}

/** Sign up a fresh learner, onboard, and set the first concept as today's focus. */
export async function signUpAndFocus(page: Page): Promise<{ email: string }> {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Ada Learner");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Focus2026!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await confirmEmail(page, email);
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole("button", { name: "Become an AI Engineer" }).click();
  await page.getByRole("button", { name: "Generate my roadmap" }).click();
  await expect(page).toHaveURL(/\/roadmap$/, { timeout: 60_000 });
  await page.getByRole("complementary", { name: "Topic detail" }).getByRole("button", { name: "Set as today's focus" }).click();
  await expect(page).toHaveURL(/\/today/);
  return { email };
}
