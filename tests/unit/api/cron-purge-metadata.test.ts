import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const bearer = "unit-cron-bearer";
vi.mock("@/config/env", () => ({ getEnv: () => ({ CRON_SECRET: bearer }) }));
const calls: string[] = [];
let result: { data: unknown; error: unknown } = { data: null, error: null };
vi.mock("@/server/db/service-client", () => ({
  getServiceClient: () => ({ rpc: async (name: string) => (calls.push(name), result) }),
}));
const { GET } = await import("@/app/api/cron/purge-metadata/route");

const URL = "https://x/api/cron/purge-metadata";

// T-M6-06 (spec 6.2): bearer required; the job calls purge_metadata() and returns counts.
describe("purge-metadata cron", () => {
  beforeEach(() => {
    calls.length = 0;
    result = { data: { verification_requests: 2, audit: 5, consents: 1 }, error: null };
  });

  it("rejects calls without the bearer secret", async () => {
    expect((await GET(new NextRequest(URL))).status).toBe(401);
    expect((await GET(new NextRequest(URL, { headers: { authorization: "Bearer nope" } }))).status).toBe(401);
    expect(calls).toEqual([]);
  });

  it("purges and reports counts", async () => {
    const res = await GET(new NextRequest(URL, { headers: { authorization: `Bearer ${bearer}` } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: { verificationRequests: 2, audit: 5, consents: 1 } });
    expect(calls).toEqual(["purge_metadata"]);
  });

  it("a DB failure is a 500 without details", async () => {
    result = { data: null, error: { message: "boom" } };
    const res = await GET(new NextRequest(URL, { headers: { authorization: `Bearer ${bearer}` } }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("boom");
  });
});
