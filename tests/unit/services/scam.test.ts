import { beforeEach, describe, expect, it, vi } from "vitest";
import { phoneHmac } from "@/lib/phone";
import { submitScamReportSchema } from "@/server/validators/scam.schema";
import { code, fakeDb } from "../helpers/fake-db";

const PEPPER = "unit-phone-pepper-0123456789";
const SALT = `${PEPPER}-ip`;
vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ PHONE_HMAC_PEPPER: PEPPER, IP_HASH_SALT: SALT }) }));
const logs: unknown[] = [];
vi.mock("@/lib/logger", () => ({ logger: { error: (...a: unknown[]) => logs.push(a), warn: (...a: unknown[]) => logs.push(a), info: (...a: unknown[]) => logs.push(a) } }));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => f.db }));
const svc = await import("@/server/services/scam.service");

const RID = "33333333-3333-4333-8333-333333333333";
const PLAIN = "99112233";
const ev = `${RID}/44444444-4444-4444-8444-444444444444.png`;
const input = (over: Record<string, unknown> = {}) => submitScamReportSchema.parse({
  reportId: RID, subjectKind: "phone", subject: "+976 9911-2233", scamType: "fake_payment",
  description: "Хуурамч шилжүүлгийн баримт явуулсан.", evidencePaths: [ev], consent: true, ...over,
});
const allowed = { data: { allowed: true, remaining: 1, retry_after_sec: 0 } };

// AC-M3-09 (verified, 5/day), AC-M3-10 (phone HMAC only), AC-M3-11/12 (public check).
describe("scam.service", () => {
  beforeEach(() => {
    f.reset();
    logs.length = 0;
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", allowed).on("rpc:submit_scam_report", { data: RID });
  });

  it("submits a phone subject as HMAC bytes only; the plain number never leaves", async () => {
    const r = await svc.submitScamReport(input());
    expect(r).toEqual({ ok: true, data: { id: RID } });
    const args = f.argsOf("rpc:submit_scam_report", "args")[0]![0] as Record<string, unknown>;
    expect(args.p_phone_hmac).toBe(`\\x${phoneHmac(PLAIN, PEPPER)!.toString("hex")}`);
    expect(args.p_handle).toBeNull();
    expect(JSON.stringify([args, r, logs])).not.toContain(PLAIN);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([expect.objectContaining({ scope: "scam_report", max: 5 })]);
  });

  it("unverified NOT_VERIFIED; over the limit RATE_LIMITED; DB evidence check VALIDATION", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.submitScamReport(input()))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 9 } });
    expect(code(await svc.submitScamReport(input()))).toBe("RATE_LIMITED");
    f.on("rpc:check_rate_limit", allowed).on("rpc:submit_scam_report", { error: { code: "22023", message: "submit_scam_report: evidence required" } });
    expect(await svc.submitScamReport(input())).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { evidencePaths: expect.any(String) } } });
  });

  it("checks by phone through the HMAC and by profile link through the handle", async () => {
    f.on("rpc:scam_check", { data: [{ id: RID, subject_handle: "bat", scam_type: "fake_payment", decided_at: "2026-12-05T00:00:00Z", decision_summary: "Нотлогдсон", response: null, is_demo: false }] });
    const r = await svc.checkScam("9911 2233", "203.0.113.5");
    expect(r).toMatchObject({ ok: true, data: { matches: [{ id: RID, username: "bat", type: "fake_payment" }], disclaimer: expect.any(String) } });
    expect(JSON.stringify([f.calls, r, logs])).not.toContain(PLAIN);
    await svc.checkScam("https://x.mn/u/Bat", "203.0.113.5");
    expect(f.argsOf("rpc:scam_check", "args").at(-1)).toEqual([{ p_handle: "bat" }]);
    expect(JSON.stringify(f.argsOf("rpc:check_rate_limit", "args"))).not.toContain("203.0.113.5");
  });

  it("an unparseable query is a neutral empty answer; over 30/min is RATE_LIMITED", async () => {
    expect(await svc.checkScam("Бат-Эрдэнэ", "203.0.113.5")).toMatchObject({ ok: true, data: { matches: [] } });
    expect(f.callsTo("rpc:scam_check")).toHaveLength(0);
    f.on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 30 } });
    expect(code(await svc.checkScam("bat", "203.0.113.5"))).toBe("RATE_LIMITED");
  });

  it("respond maps not_allowed and already open", async () => {
    f.on("rpc:respond_scam_report", { error: { code: "42501", message: "respond_scam_report: not_allowed" } });
    const body = { reportId: RID, kind: "response" as const, body: "Би бараагаа илгээсэн." };
    expect(code(await svc.respondToScamReport(body))).toBe("FORBIDDEN");
    f.on("rpc:respond_scam_report", { error: { code: "23505", message: "respond_scam_report: already open" } });
    expect(code(await svc.respondToScamReport(body))).toBe("CONFLICT");
  });
});
