import { expect, test } from "@playwright/test";
import { sql } from "drizzle-orm";
import { createDb } from "@focuspath/db";
import { signUpAndFocus } from "./helpers";

/** "Never miss two days": streak nudges on Today, history on Progress, and the email opt-out. */
test("streak nudges and history", async ({ page }) => {
  const { db, close } = createDb(process.env.TEST_DATABASE_URL!, { max: 1 });
  try {
    const { email } = await signUpAndFocus(page);

    await test.step("a new learner is invited to start a streak", async () => {
      await expect(page.getByRole("region", { name: "Fresh start" })).toBeVisible();
      await expect(page.getByRole("link", { name: "0-day streak" })).toBeVisible();
    });

    await test.step("submitting a quiz counts the day", async () => {
      await page.getByRole("region", { name: "Today's tasks" }).getByRole("button", { name: /quiz/i }).click();
      await expect(page).toHaveURL(/\/quiz\//, { timeout: 30_000 });
      const questions = page.locator("fieldset");
      const n = await questions.count();
      // Any submission is evidence, pass or fail.
      for (let i = 0; i < n; i++) await questions.nth(i).getByRole("radio").first().check();
      await page.getByRole("button", { name: "Submit answers" }).click();
      await expect(page).toHaveURL(/\/results\//, { timeout: 30_000 });

      await page.getByRole("link", { name: "Today" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Today counts" })).toBeVisible();
      await expect(page.getByRole("link", { name: "1-day streak" })).toBeVisible();
    });

    await test.step("progress shows today in the streak history", async () => {
      await page.getByRole("link", { name: "1-day streak" }).click();
      await expect(page).toHaveURL(/\/progress#streak/);
      const history = page.getByRole("region", { name: "Streak" });
      await expect(history).toContainText("1 of 30 days with evidence");
      await expect(history.getByRole("listitem").last()).toHaveAttribute("data-active", "true");
    });

    await test.step("the day after a miss asks for one small task", async () => {
      // Pretend the last evidence was two days ago in the learner's own timezone.
      await db.execute(sql`
        with u as (
          select u.id, (now() at time zone lp.timezone)::date as today
          from users u join learner_profiles lp on lp.user_id = u.id
          where u.email = ${email}
        ), moved as (
          update activity_days a set day = u.today - 2 from u where a.user_id = u.id
        )
        update streaks s set last_evidence_date = u.today - 2 from u where s.user_id = u.id`);
      await page.goto("/today");
      const nudge = page.getByRole("region", { name: "Don't miss two days" });
      await expect(nudge).toContainText("You missed yesterday. Don't miss twice.");
      await expect(nudge.getByRole("button", { name: /^Do the .* task$/ })).toBeVisible();
      await expect(page.getByRole("link", { name: "0-day streak" })).toBeVisible();
    });

    await test.step("streak reminder emails can be turned off (persists)", async () => {
      await page.goto("/settings#notifications");
      const toggle = page.getByRole("switch", { name: "Streak reminders" });
      await expect(toggle).toHaveAttribute("aria-checked", "true");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-checked", "false");
      await page.reload();
      await expect(page.getByRole("switch", { name: "Streak reminders" })).toHaveAttribute("aria-checked", "false");
      await expect(page.getByRole("switch", { name: "Revision reminders" })).toHaveAttribute("aria-checked", "true");
    });
  } finally {
    await close();
  }
});
