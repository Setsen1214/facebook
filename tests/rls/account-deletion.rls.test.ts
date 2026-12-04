import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";

// account_deletion_requests + request/cancel functions (AC-M1-20, AC-M1-20a, AC-X-01).
let owner: FreshUser;
let other: FreshUser;
const DAY_MS = 86_400_000;

beforeAll(async () => {
  owner = await freshUser("del-owner");
  other = await freshUser("del-other");
});
afterAll(async () => {
  for (const u of [owner, other]) if (u) await dropUser(u.id);
});

const statusOf = async (id: string) => (await admin().from("profiles").select("status").eq("id", id).single()).data?.status;

describe("account deletion", () => {
  it("clients cannot write requests or profile status directly", async () => {
    const ins = await owner.db.from("account_deletion_requests").insert({ user_id: owner.id });
    expect(ins.error).not.toBeNull();
    const upd = await owner.db.from("profiles").update({ status: "deactivated" } as never).eq("id", owner.id);
    expect(upd.error).not.toBeNull();
    expect(await statusOf(owner.id)).toBe("active");
  });

  it("anon cannot request deletion", async () => {
    const { error } = await anon().rpc("request_account_deletion");
    expect(error).not.toBeNull();
  });

  it("request deactivates now and returns a date 30 days ahead", async () => {
    const { data, error } = await owner.db.rpc("request_account_deletion");
    expect(error).toBeNull();
    const days = (new Date(data as string).getTime() - Date.now()) / DAY_MS;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(30.1);
    expect(await statusOf(owner.id)).toBe("deactivated");
    expect((await admin().rpc("is_active", { uid: owner.id })).data).toBe(false);
  });

  it("the owner sees the request; another user sees neither it nor the hidden profile", async () => {
    expect((await owner.db.from("account_deletion_requests").select("user_id")).data).toHaveLength(1);
    expect((await other.db.from("account_deletion_requests").select("user_id")).data).toHaveLength(0);
    expect((await other.db.from("profiles").select("id").eq("id", owner.id)).data).toHaveLength(0);
  });

  it("a deactivated session can still cancel; cancel restores active; a second cancel is P0002", async () => {
    expect((await owner.db.rpc("cancel_account_deletion")).error).toBeNull();
    expect(await statusOf(owner.id)).toBe("active");
    const again = await owner.db.rpc("cancel_account_deletion");
    expect(again.error?.code).toBe("P0002");
  });

  it("cancel after the 30-day grace period is refused", async () => {
    await owner.db.rpc("request_account_deletion");
    const past = new Date(Date.now() - 31 * DAY_MS).toISOString();
    await admin().from("account_deletion_requests").update({ requested_at: past }).eq("user_id", owner.id);
    expect((await owner.db.rpc("cancel_account_deletion")).error?.code).toBe("P0002");
    expect(await statusOf(owner.id)).toBe("deactivated");
  });

  it("users cannot run the anonymizer or list due deletions", async () => {
    expect((await owner.db.rpc("anonymize_user", { p_uid: owner.id })).error).not.toBeNull();
    expect((await owner.db.rpc("due_account_deletions", {})).error).not.toBeNull();
    expect(await statusOf(owner.id)).toBe("deactivated");
  });
});
