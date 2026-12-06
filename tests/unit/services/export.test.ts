import { beforeEach, describe, expect, it, vi } from "vitest";
import { EXPORT_SECTIONS, RPC_SECTIONS, TABLE_SECTIONS } from "@/lib/export-sections";
import { signReauth } from "@/lib/reauth";

vi.mock("server-only", () => ({}));
const KEY = "test-salt-with-at-least-16-chars";
vi.mock("@/config/env", () => ({ getEnv: () => ({ REAUTH_SECRET: KEY }) }));
const checkLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  rateLimited: (d: { retryAfterSec: number }) => ({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: d.retryAfterSec } }),
}));

// Fake client: records every table and filter, and returns one row per table.
const calls: { table: string; columns: string; filter: [string, string] }[] = [];
const getUser = vi.fn();
const rpc = vi.fn(async () => ({ data: Object.fromEntries(RPC_SECTIONS.map((s) => [s.key, [{ table: s.table }]])), error: null }));
const db = {
  auth: { getUser },
  rpc,
  from: (table: string) => ({
    select: (columns: string) => ({
      eq: (col: string, val: string) => {
        calls.push({ table, columns, filter: [col, val] });
        const res = { data: table === "consents" || table === "user_sanctions" ? [{ table }] : { table }, error: null };
        return { maybeSingle: async () => res, order: async () => res, then: (f: (v: unknown) => unknown) => f(res) };
      },
      or: (filter: string) => {
        calls.push({ table, columns, filter: ["or", filter] });
        return { limit: async () => ({ data: [{ table }], error: null }) };
      },
    }),
  }),
};
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));

const { exportMyData } = await import("@/server/services/export.service");
const NOW = 2_000_000_000;

describe("export.service (AC-M1-19)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.length = 0;
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "bat@example.mn", created_at: "2026-01-01" } } });
    checkLimit.mockResolvedValue({ allowed: true, remaining: 2, retryAfterSec: 0 });
  });

  it("requires a session", async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } });
    expect(await exportMyData({ reauthToken: signReauth("u1", NOW, KEY), nowSec: NOW })).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });

  it("requires re-auth within 10 minutes, for this user", async () => {
    for (const token of [undefined, "junk", signReauth("u1", NOW - 601, KEY), signReauth("u2", NOW, KEY)]) {
      expect(await exportMyData({ reauthToken: token, nowSec: NOW })).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
    }
    expect(checkLimit).not.toHaveBeenCalled();
  });

  it("is limited to 3 per day per user, counted with the user's client", async () => {
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 3600 });
    expect(await exportMyData({ reauthToken: signReauth("u1", NOW, KEY), nowSec: NOW })).toMatchObject({ error: { code: "RATE_LIMITED" } });
    expect(checkLimit).toHaveBeenCalledWith("export", "u1", db);
  });

  it("returns only the user's own rows and never image paths", async () => {
    const r = await exportMyData({ reauthToken: signReauth("u1", NOW - 60, KEY), nowSec: NOW });
    if (!r.ok) throw new Error("expected ok");
    expect(r.data.account).toEqual({ email: "bat@example.mn", createdAt: "2026-01-01" });
    expect(Object.keys(r.data)).toEqual(
      expect.arrayContaining(["profile", "private", "role", "consents", "sanctions", "deletionRequest"]),
    );
    expect(calls.length).toBe(6 + TABLE_SECTIONS.length);
    expect(rpc).toHaveBeenCalledWith("export_my_rows");
    for (const c of calls) {
      if (c.filter[0] === "or") expect(c.filter[1].split(",").every((f) => f.endsWith(".eq.u1"))).toBe(true);
      else expect(c.filter[1]).toBe("u1");
      expect(c.columns).not.toMatch(/path|image|selfie|front|hash|token|reviewer|decided_by/);
    }
    expect(r.data.teenPosts).toEqual([{ table: "teen_posts" }]);
  });

  it("reads sent messages and teen sections through export_my_rows (review M4)", () => {
    expect(RPC_SECTIONS.map((s) => s.key)).toEqual(expect.arrayContaining(["messagesSent", "teenPosts", "teenProfile", "teenComments"]));
    expect(TABLE_SECTIONS.length + RPC_SECTIONS.length).toBe(EXPORT_SECTIONS.length);
  });

  it("covers every user-data table added since M1", () => {
    const tables = new Set(EXPORT_SECTIONS.map((s) => s.table));
    for (const t of ["verifications", "posts", "comments", "likes", "messages", "follows", "listings", "deals", "reviews",
      "scam_reports", "articles", "context_notes", "note_ratings", "teen_profiles", "teen_posts", "parent_links", "invite_links",
      "user_activity_days"]) {
      expect(tables.has(t), t).toBe(true);
    }
  });
});
