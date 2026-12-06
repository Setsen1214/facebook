import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
type Res = { data?: unknown; error?: unknown };
let rpcs: Record<string, Res> = {};
const calls: string[] = [];
let removeError: unknown = null;
const removed: [string, string[]][] = [];
vi.mock("@/server/db/service-client", () => ({
  getServiceClient: () => ({
    rpc: async (name: string) => (calls.push(name), { data: null, error: null, ...rpcs[name] }),
    storage: { from: (b: string) => ({ remove: async (p: string[]) => (removed.push([b, p]), { error: removeError }) }) },
    auth: { admin: { deleteUser: async () => (calls.push("deleteUser"), { error: null }) } },
  }),
}));
const { anonymizeDueAccounts } = await import("@/server/services/cron-anonymize.service");

const objs = (n: number, bucket: string) => Array.from({ length: n }, (_, i) => ({ bucket, path: `u1/${i}.webp` }));

// Anonymize cron (AC-M1-20) with the M6 storage scrub: every bucket, in chunks of 100, before
// anonymize_user; a scrub failure skips the account (retried by the next run).
describe("anonymizeDueAccounts", () => {
  beforeEach(() => {
    calls.length = 0;
    removed.length = 0;
    removeError = null;
    rpcs = {
      due_account_deletions: { data: ["u1"] },
      user_storage_objects: { data: [...objs(150, "media-public"), ...objs(1, "outlet-docs"), ...objs(2, "teen-media")] },
    };
  });

  it("scrubs storage per bucket in chunks, then anonymizes and deletes the auth user", async () => {
    expect(await anonymizeDueAccounts()).toEqual({ ok: true, data: { anonymized: 1, failed: 0 } });
    expect(removed.map(([b, p]) => [b, p.length])).toEqual([["media-public", 100], ["media-public", 50], ["outlet-docs", 1], ["teen-media", 2]]);
    expect(calls).toEqual(["due_account_deletions", "user_storage_objects", "anonymize_user", "deleteUser"]);
  });

  it("a failed removal skips the account before anything is anonymized", async () => {
    removeError = { message: "x" };
    expect(await anonymizeDueAccounts()).toEqual({ ok: true, data: { anonymized: 0, failed: 1 } });
    expect(calls).not.toContain("anonymize_user");
  });

  it("a failed listing also skips the account", async () => {
    rpcs.user_storage_objects = { error: { message: "x" } };
    expect(await anonymizeDueAccounts()).toEqual({ ok: true, data: { anonymized: 0, failed: 1 } });
    expect(calls).not.toContain("anonymize_user");
  });
});
