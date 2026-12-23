import { expect, test } from "@playwright/test";
import { mailLink, signUpAndFocus } from "./helpers";

const OLD_PW = "Focus2026!";
const NEW_PW = "Focus2027!Better";

/** Account settings: name, username cooldown, password, reminders, export, deletion by email. */
test("account settings and deletion", async ({ page }) => {
  const { email } = await signUpAndFocus(page);
  const username = `ada_${Date.now().toString(36)}`;

  await test.step("open settings from the sidebar", async () => {
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Your account" })).toBeVisible();
  });

  await test.step("change display name", async () => {
    await page.getByLabel("Display name").fill("Ada Lovelace");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByText("Name updated")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" }).getByText("Ada Lovelace")).toBeVisible();
  });

  await test.step("set a username, which then locks", async () => {
    await page.getByLabel("Username").fill(username.toUpperCase());
    await expect(page.getByText(`@${username} is available.`)).toBeVisible();
    await page.getByRole("button", { name: "Set username" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/You can change your username again on/)).toBeVisible();
    await expect(page.getByLabel("Username")).toBeDisabled();
  });

  await test.step("change password", async () => {
    await page.getByLabel("Current password").fill(OLD_PW);
    await page.getByLabel("New password", { exact: true }).fill(NEW_PW);
    await page.getByLabel("Confirm new password").fill(NEW_PW);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText(/Password updated/)).toBeVisible();
  });

  await test.step("turn off revision reminders (persists)", async () => {
    const toggle = page.getByRole("switch", { name: "Revision reminders" });
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await page.reload();
    await expect(page.getByRole("switch", { name: "Revision reminders" })).toHaveAttribute("aria-checked", "false");
  });

  await test.step("download my data", async () => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download my data" }).click();
    expect((await download).suggestedFilename()).toMatch(/^focuspath-export-\d{4}-\d{2}-\d{2}\.json$/);
  });

  await test.step("request deletion: needs the typed handle and the password", async () => {
    await page.getByRole("button", { name: "Delete my account…" }).click();
    const dialog = page.getByRole("dialog");
    const submit = dialog.getByRole("button", { name: "Email me a confirmation link" });
    await dialog.getByLabel(/to confirm/).fill(username);
    await dialog.getByLabel("Your password").fill("wrong-password");
    await submit.click();
    await expect(dialog.getByText("That password isn't right.")).toBeVisible();
    await dialog.getByLabel("Your password").fill(NEW_PW);
    await submit.click();
    await expect(dialog.getByText(/We sent a confirmation link/)).toBeVisible();
  });

  await test.step("the email link only deletes after an explicit click", async () => {
    const link = await mailLink(page, email, "Confirm deleting your FocusPath account", /https?:\/\/\S+\/settings\/delete\/confirm\?token=\S+/);
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "Delete your account" })).toBeVisible();
    await page.getByRole("button", { name: "Permanently delete my account" }).click();
    await expect(page).toHaveURL(/\/login\?deleted=1/);
    await expect(page.getByText("Your account and all of its data have been deleted.")).toBeVisible();
  });

  await test.step("the old credentials no longer work", async () => {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(NEW_PW);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/That email and password don.t match/)).toBeVisible();
  });
});
