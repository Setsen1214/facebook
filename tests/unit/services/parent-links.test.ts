import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashParentEmail, hashParentToken, newParentToken } from "@/lib/parent-token";
import { respondParentLinkSchema } from "@/server/validators/teen.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "http://localhost:3100" }) }));
const sent: { to: string; text: string }[] = [];
let mailOk = true;
vi.mock("@/server/services/mailer.service", () => ({ sendMail: async (m: { to: string; text: string }) => (sent.push(m), mailOk ? { ok: true, transport: "outbox" } : { ok: false }) }));
const svc = await import("@/server/services/parent-links.service");

const LINK = "55555555-5555-4555-8555-555555555555";
const allow = { data: { allowed: true, remaining: 4, retry_after_sec: 0 } };

// T-M5-16 (AC-M5-05..07): email never persisted, hashed one-time token, consent + attestation, revoke.
describe("parent-links.service", () => {
  beforeEach(() => {
    f.reset();
    sent.length = 0;
    mailOk = true;
    f.on("rpc:check_rate_limit", allow).on("rpc:create_parent_link", { data: LINK }).on("teen_profiles", { data: { display_name: "Туяа" } });
  });

  it("sends the token by mail and stores only hashes", async () => {
    expect(await svc.inviteParent({ parentEmail: "parent@example.mn" })).toEqual({ ok: true, data: {} });
    const [args] = f.argsOf("rpc:create_parent_link", "args")[0] as [{ p_email_hash: string; p_token_hash: string }];
    expect(args.p_email_hash).toBe(hashParentEmail("parent@example.mn"));
    const token = new URL(sent[0]!.text.match(/http\S+/)![0]).searchParams.get("token")!;
    expect(args.p_token_hash).toBe(hashParentToken(token));
    expect(JSON.stringify(args)).not.toMatch(/parent@|example/);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "parent_invite", subject: "self", window_sec: 86400, max: 5 }]);
  });

  it("revokes the new link when the mail fails; maps DB errors", async () => {
    mailOk = false;
    expect(code(await svc.inviteParent({ parentEmail: "parent@example.mn" }))).toBe("INTERNAL");
    expect(f.argsOf("rpc:revoke_parent_link", "args")[0]).toEqual([{ p_link: LINK }]);
    f.on("rpc:create_parent_link", { error: { message: "teen_limit", code: "P0001" } });
    expect(code(await svc.inviteParent({ parentEmail: "p@x.mn" }))).toBe("CONFLICT");
  });

  it("acceptance needs attestation and guardian consent", async () => {
    const token = newParentToken();
    expect(respondParentLinkSchema.safeParse({ token, accept: true, attestBirthdate: false, consent: true }).success).toBe(false);
    expect(respondParentLinkSchema.safeParse({ token, accept: true, attestBirthdate: true, consent: false }).success).toBe(false);
    expect(respondParentLinkSchema.safeParse({ token, accept: false, attestBirthdate: false, consent: false }).success).toBe(true);
    f.on("rpc:respond_parent_link", { data: LINK });
    expect(await svc.respondParentLink({ token, accept: true, attestBirthdate: true, consent: true })).toEqual({ ok: true, data: { linkId: LINK } });
    expect(f.argsOf("rpc:respond_parent_link", "args")[0]).toEqual([{ p_token_hash: hashParentToken(token), p_accept: true, p_attest: true, p_consent_version: "2026-12-draft" }]);
  });

  it("maps reused, expired, unverified and under-18 responses", async () => {
    const token = newParentToken();
    const input = { token, accept: true, attestBirthdate: true, consent: true };
    for (const [message, expected] of [["invalid_token", "NOT_FOUND"], ["expired", "VALIDATION"], ["not_verified", "NOT_VERIFIED"], ["under_18", "AGE_RESTRICTED"], ["email_mismatch", "FORBIDDEN"]] as const) {
      f.on("rpc:respond_parent_link", { error: { message } });
      expect(code(await svc.respondParentLink(input))).toBe(expected);
    }
  });

  it("revokes and lists links; never uses the service role", async () => {
    expect(await svc.revokeParentLink(LINK)).toEqual({ ok: true, data: {} });
    f.on("parent_links", { data: [{ id: LINK, teen_id: "t", parent_id: null, status: "invited", approved_at: null, expires_at: "x", created_at: "y" }] });
    expect(await svc.myParentLinks("teen")).toMatchObject({ ok: true, data: [{ id: LINK, status: "invited" }] });
    for (const file of ["src/server/services/parent-links.service.ts", "src/server/db/queries/teen-links.ts"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/service-client|getServiceClient/);
    }
  });
});
