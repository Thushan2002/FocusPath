import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { accounts, users } from "@focuspath/db";
import { isAppError } from "@/lib/errors";
import { db } from "@/server/infra/db";
import { changeUsername, exportUserData, getAccountOverview, isUsernameAvailable } from "./account";

// Integration test: runs against TEST_DATABASE_URL (see src/test/setup.ts).
const created: string[] = [];

async function makeUser() {
  const id = `test-${randomUUID()}`;
  await db().insert(users).values({ id, name: "Test", email: `${id}@example.com`, emailVerified: true });
  await db().insert(accounts).values({ id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: "hash-secret", accessToken: "tok-secret" });
  created.push(id);
  return id;
}

const handle = () => `t_${randomUUID().replaceAll("-", "").slice(0, 12)}`;

async function expect409(p: Promise<unknown>, match: RegExp) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isAppError(err) && err.status).toBe(409);
  expect((err as Error).message).toMatch(match);
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("account DAL", () => {
  let userId: string;
  beforeEach(async () => {
    userId = await makeUser();
  });
  afterAll(async () => {
    if (created.length) await db().delete(users).where(inArray(users.id, created));
  });

  it("sets a first username and then locks it for the cooldown", async () => {
    const first = handle();
    const o = await changeUsername(userId, first);
    expect(o.username).toBe(first);
    expect(o.usernameLockedUntil).not.toBeNull();
    await expect409(changeUsername(userId, handle()), /change your username again on/);
  });

  it("re-submitting the current name is a no-op, not a cooldown error", async () => {
    const name = handle();
    await changeUsername(userId, name);
    await expect(changeUsername(userId, name)).resolves.toMatchObject({ username: name });
  });

  it("allows a change once the cooldown has passed", async () => {
    await changeUsername(userId, handle());
    await db().update(users).set({ usernameChangedAt: new Date(Date.now() - 91 * 86_400_000) }).where(eq(users.id, userId));
    const next = handle();
    await expect(changeUsername(userId, next)).resolves.toMatchObject({ username: next });
  });

  it("lets only one of two concurrent changes through", async () => {
    const results = await Promise.allSettled([changeUsername(userId, handle()), changeUsername(userId, handle())]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("rejects a username another user has", async () => {
    const taken = handle();
    await changeUsername(userId, taken);
    const other = await makeUser();
    expect(await isUsernameAvailable(other, taken)).toBe(false);
    expect(await isUsernameAvailable(userId, taken)).toBe(true); // your own name
    await expect409(changeUsername(other, taken), /taken/);
  });

  it("reports password presence and exports no secrets", async () => {
    expect((await getAccountOverview(userId)).hasPassword).toBe(true);
    const dump = JSON.stringify(await exportUserData(userId));
    expect(dump).toContain(`${userId}@example.com`);
    expect(dump).not.toContain("hash-secret");
    expect(dump).not.toContain("tok-secret");
  });
});
