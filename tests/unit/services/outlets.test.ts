import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyOutletSchema } from "@/server/validators/news.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/outlets.service");

const OID = "22222222-2222-4222-8222-222222222222";
const apply = applyOutletSchema.parse({
  id: OID, name: "Өдрийн сонин", description: "Бид үнэн зөв мэдээ хүргэх зорилготой.", certPath: `${OID}/${OID}.png`, consent: true,
});
const row = { id: OID, name: "Өдрийн сонин", slug: "udriin-sonin-abcdef", description: "x", status: "approved", is_demo: false, created_at: "2026-12-06T00:00:00Z" };

// AC-M4-01 (verified, consent, certificate, one pending), AC-M4-05 (follows).
describe("outlets.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", { data: { allowed: true, remaining: 2, retry_after_sec: 0 } });
  });

  it("applies through apply_outlet with a transliterated slug, consent version and rate limit", async () => {
    expect(await svc.applyOutlet(apply)).toEqual({ ok: true, data: { id: OID } });
    const [args] = f.argsOf("rpc:apply_outlet", "args")[0] as [Record<string, string>];
    expect(args).toMatchObject({ p_id: OID, p_name: "Өдрийн сонин", p_cert_path: `${OID}/${OID}.png` });
    expect(args.p_slug).toMatch(/^udriin-sonin-[a-f0-9]{6}$/);
    expect(args.p_consent_version).toBeTruthy();
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([expect.objectContaining({ scope: "outlet_apply" })]);
  });

  it("unverified is NOT_VERIFIED; a pending application is CONFLICT; a bad certificate is VALIDATION", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.applyOutlet(apply))).toBe("NOT_VERIFIED");
    expect(f.callsTo("rpc:apply_outlet")).toHaveLength(0);
    f.on("rpc:is_verified", { data: true }).on("rpc:apply_outlet", { error: { code: "23505" } });
    expect(code(await svc.applyOutlet(apply))).toBe("CONFLICT");
    f.on("rpc:apply_outlet", { error: { code: "22023" } });
    expect(await svc.applyOutlet(apply)).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { certPath: expect.any(String) } } });
    f.on("rpc:apply_outlet", { error: { code: "XX000" } });
    await expect(svc.applyOutlet(apply)).rejects.toThrow();
  });

  it("lists approved outlets with the follow state", async () => {
    f.on("outlets", { data: [row] }).on("outlet_follows", { data: [{ outlet_id: OID }] });
    const r = await svc.listOutlets();
    expect(r).toMatchObject({ ok: true, data: [{ id: OID, slug: row.slug, following: true }] });
    expect(f.callsTo("outlets")[0]!.ops).toContainEqual(["eq", ["status", "approved"]]);
  });

  it("follow is idempotent; a non-approved outlet is NOT_FOUND; unfollow deletes the own row", async () => {
    f.on("outlet_follows", { error: { code: "23505" } });
    expect(code(await svc.followOutlet(OID))).toBe("ok");
    f.on("outlet_follows", { error: { code: "42501" } });
    expect(code(await svc.followOutlet(OID))).toBe("NOT_FOUND");
    f.on("outlet_follows", {});
    expect(code(await svc.unfollowOutlet(OID))).toBe("ok");
    expect(f.callsTo("outlet_follows").at(-1)!.ops.map(([o]) => o)).toEqual(["delete", "eq", "eq"]);
  });

  it("signed-out callers are UNAUTHENTICATED", async () => {
    f.signOut();
    expect(code(await svc.listOutlets())).toBe("UNAUTHENTICATED");
    expect(code(await svc.followOutlet(OID))).toBe("UNAUTHENTICATED");
  });
});
