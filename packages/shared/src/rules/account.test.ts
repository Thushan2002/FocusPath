import { describe, expect, it } from "vitest";
import { DisplayNameSchema, ProfileUpdateSchema, UsernameSchema } from "../api";
import { isValidTimeZone, nextUsernameChangeAt, USERNAME_COOLDOWN_DAYS } from "./account";

const DAY = 24 * 60 * 60 * 1000;

describe("UsernameSchema", () => {
  it("normalises case and whitespace", () => {
    expect(UsernameSchema.parse("  Ada_Lovelace ")).toBe("ada_lovelace");
  });

  it.each(["abc", "a1b", "ada_99", "x".repeat(20)])("accepts %s", (u) => {
    expect(UsernameSchema.safeParse(u).success).toBe(true);
  });

  it.each(["ab", "x".repeat(21), "_ada", "ada_", "ada-l", "ada.l", "ad a", "añá"])(
    "rejects %s",
    (u) => {
      expect(UsernameSchema.safeParse(u).success).toBe(false);
    },
  );

  it("rejects reserved names in any case", () => {
    expect(UsernameSchema.safeParse("Admin").success).toBe(false);
    expect(UsernameSchema.safeParse("settings").success).toBe(false);
  });
});

describe("DisplayNameSchema", () => {
  it("trims and bounds length", () => {
    expect(DisplayNameSchema.parse("  Ada  ")).toBe("Ada");
    expect(DisplayNameSchema.safeParse("   ").success).toBe(false);
    expect(DisplayNameSchema.safeParse("x".repeat(61)).success).toBe(false);
  });
});

describe("nextUsernameChangeAt", () => {
  const now = new Date("2026-06-01T00:00:00Z");

  it("allows a change when never set", () => {
    expect(nextUsernameChangeAt(null, now)).toBeNull();
  });

  it("locks for the cooldown after a change", () => {
    const changed = new Date(now.getTime() - 10 * DAY);
    expect(nextUsernameChangeAt(changed, now)?.getTime()).toBe(
      changed.getTime() + USERNAME_COOLDOWN_DAYS * DAY,
    );
  });

  it("unlocks once the cooldown has passed", () => {
    expect(nextUsernameChangeAt(new Date(now.getTime() - USERNAME_COOLDOWN_DAYS * DAY), now)).toBeNull();
  });
});

describe("timezones", () => {
  it("accepts IANA names and UTC, rejects junk", () => {
    expect(isValidTimeZone("Europe/London")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });

  it("ProfileUpdateSchema validates timezone and target months", () => {
    expect(ProfileUpdateSchema.safeParse({ timezone: "Asia/Colombo", targetMonths: 6 }).success).toBe(true);
    expect(ProfileUpdateSchema.safeParse({ timezone: "nope" }).success).toBe(false);
    expect(ProfileUpdateSchema.safeParse({ targetMonths: 5 }).success).toBe(false);
  });
});
