import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { spotCheckSample } from "@/lib/spot-check";
import { decideTeenContentSchema } from "@/server/validators/teen-content.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const requireStaff = vi.fn();
vi.mock("@/server/services/admin-guard.service", () => ({ requireStaff: (...a: unknown[]) => requireStaff(...a) }));
const svc = await import("@/server/services/admin-teen.service");

const NOW = new Date("2026-12-07T12:00:00Z");
const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const uid = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;
const PAGE = { cursor: null, limit: 10 };

// T-M5-22 (AC-M5-07, AC-M5-12, AC-M5-13): priority then age, 12 h SLA, reasoned decisions, spot-check.
describe("admin-teen.service", () => {
  beforeEach(() => {
    f.reset();
    requireStaff.mockResolvedValue({ ok: true, data: { userId: "mod", role: "moderator" } });
  });

  it("orders reported items first, then oldest; marks 12 h breaches", async () => {
    f.on("reports", { data: [{ target_id: uid(9) }] })
      .on("teen_posts", { data: [] }, { data: [{ id: uid(1), author_id: "a", body: "x", created_at: ago(2) }, { id: uid(2), author_id: "a", body: "y", created_at: ago(13) }] })
      .on("teen_groups", { data: [{ id: uid(9), created_by: "b", name: "Шатар", created_at: ago(1) }] }, { data: [] });
    const r = await svc.listTeenQueue(PAGE);
    expect(r.ok && r.data.items.map((i) => [i.id, i.priority, i.slaBreached])).toEqual([[uid(9), "urgent", false], [uid(2), "normal", true], [uid(1), "normal", false]]);
    expect(r.ok && r.data.nextCursor).toBeNull();
  });

  it("reported tier uses `in`, the rest excludes them; both keyset-ordered before the limit", async () => {
    f.on("reports", { data: [{ target_id: uid(9) }, { target_id: "not-a-uuid" }] }).on("teen_posts", { data: [] }).on("teen_groups", { data: [] });
    await svc.listTeenQueue(PAGE);
    const [reported, rest] = f.callsTo("teen_posts").map((c) => c.ops);
    expect(reported).toContainEqual(["in", ["id", [uid(9)]]]);
    expect(rest).toContainEqual(["not", ["id", "in", `(${uid(9)})`]]);
    for (const ops of [reported!, rest!]) {
      const names = ops.map(([op]) => op);
      expect(names.indexOf("order")).toBeLessThan(names.indexOf("limit"));
      expect(ops.filter(([op]) => op === "order").map(([, a]) => a)).toEqual([["created_at", { ascending: true }], ["id", { ascending: true }]]);
      expect(ops).toContainEqual(["limit", [11]]);
    }
    expect(f.argsOf("reports", "in")[0]).toEqual(["target_type", ["teen_post", "teen_group"]]);
  });

  it("pages across the two tiers with a tier cursor (AC-M6-13)", async () => {
    const posts = Array.from({ length: 11 }, (_, i) => ({ id: uid(10 + i), author_id: "a", body: "x", created_at: ago(40 - i) }));
    f.on("reports", { data: [{ target_id: uid(9) }] })
      .on("teen_posts", { data: [{ id: uid(9), author_id: "a", body: "r", created_at: ago(1) }] }, { data: posts })
      .on("teen_groups", { data: [] });
    const r = await svc.listTeenQueue(PAGE);
    if (!r.ok) throw new Error("expected ok");
    expect(r.data.items).toHaveLength(10);
    expect(r.data.items[0]).toMatchObject({ id: uid(9), priority: "urgent" });
    const next = decodeCursor(r.data.nextCursor);
    expect(next).toMatchObject({ tier: 1, id: uid(18) });
    f.reset();
    f.on("reports", { data: [{ target_id: uid(9) }] }).on("teen_posts", { data: [] }).on("teen_groups", { data: [] });
    await svc.listTeenQueue({ cursor: next, limit: 10 });
    const calls = f.callsTo("teen_posts");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.ops.some(([op]) => op === "in")).toBe(false);
    expect(calls[0]!.ops.find(([op]) => op === "or")?.[1][0]).toContain(`id.gt.${uid(18)}`);
  });

  it("reads the oldest 100 open reports, ordered before the limit (review N4)", async () => {
    f.on("reports", { data: [] }).on("teen_posts", { data: [] }).on("teen_groups", { data: [] });
    await svc.listTeenQueue(PAGE);
    const ops = f.callsTo("reports")[0]!.ops.map(([op]) => op);
    expect(ops.indexOf("order")).toBeGreaterThan(-1);
    expect(ops.indexOf("order")).toBeLessThan(ops.indexOf("limit"));
    expect(f.argsOf("reports", "order")[0]).toEqual(["created_at", { ascending: true }]);
    expect(f.argsOf("reports", "limit")[0]).toEqual([100]);
    expect(f.callsTo("teen_posts").map((c) => c.ops.map(([op]) => op))).toHaveLength(1);
  });

  it("decisions need a reason and go through decide_teen_content", async () => {
    expect(decideTeenContentSchema.safeParse({ type: "post", id: "6a7c6a5e-2b2b-4c4c-8d8d-111111111111", decision: "approve", reason: "" }).success).toBe(false);
    const id = "6a7c6a5e-2b2b-4c4c-8d8d-111111111111";
    expect(await svc.decideTeenContent({ type: "group", id, decision: "approve", reason: "Тохирсон" })).toEqual({ ok: true, data: {} });
    expect(f.argsOf("rpc:decide_teen_content", "args")[0]).toEqual([{ p_type: "group", p_id: id, p_decision: "approve", p_reason: "Тохирсон" }]);
  });

  it("refuses non-staff", async () => {
    requireStaff.mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "x" } });
    expect(code(await svc.listTeenQueue(PAGE))).toBe("FORBIDDEN");
    expect(code(await svc.listLinkSpotCheck(NOW))).toBe("FORBIDDEN");
  });

  it("samples 10% per day, at least one, stable", () => {
    const day1 = Array.from({ length: 25 }, (_, i) => ({ id: `a${i}`, approvedAt: "2026-12-06T10:00:00Z" }));
    const day2 = [{ id: "b0", approvedAt: "2026-12-07T09:00:00Z" }];
    const s = spotCheckSample([...day1, ...day2]);
    expect(s.filter((l) => l.approvedAt.startsWith("2026-12-06"))).toHaveLength(3);
    expect(s.filter((l) => l.approvedAt.startsWith("2026-12-07"))).toHaveLength(1);
    expect(spotCheckSample([...day2, ...day1].reverse())).toEqual(s);
  });

  it("spot-check reads approved links of the last 7 days with the staff session", async () => {
    f.on("parent_links", { data: [{ id: "l1", teen_id: "t", parent_id: "p", approved_at: "2026-12-07T01:00:00Z", birthdate_attested: true }] });
    expect(await svc.listLinkSpotCheck(NOW)).toEqual({ ok: true, data: [{ id: "l1", teenId: "t", parentId: "p", approvedAt: "2026-12-07T01:00:00Z", birthdateAttested: true }] });
    expect(readFileSync("src/server/services/admin-teen.service.ts", "utf8")).not.toMatch(/service-client|getServiceClient/);
  });
});
