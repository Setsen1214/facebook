import { readdirSync } from "node:fs";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const bearer = "unit-cron-bearer";
vi.mock("@/config/env", () => ({ getEnv: () => ({ CRON_SECRET: bearer }) }));
const touched = vi.fn();
vi.mock("@/server/db/service-client", () => ({
  getServiceClient: () => new Proxy({}, { get: () => touched.mockImplementation(() => { throw new Error("db touched"); }) }),
}));

// CSRF / cron (spec 6.3, AC-M6-09): every Vercel cron route answers 401 without the bearer
// CRON_SECRET (missing, wrong, or not a Bearer) before touching the database. Server
// Actions trust only same-origin plus serverActions.allowedOrigins (never a wildcard).
const ROUTES = readdirSync("src/app/api/cron");

describe("cron bearer", () => {
  it("covers every cron route", () => {
    expect(ROUTES.sort()).toEqual(["anonymize-accounts", "note-clusters", "purge-id-images", "purge-metadata"]);
  });

  it.each(ROUTES)("%s: 401 without the right bearer", async (name) => {
    const { GET } = (await import(`@/app/api/cron/${name}/route`)) as { GET: (r: NextRequest) => Promise<Response> };
    const url = `https://x/api/cron/${name}`;
    for (const authorization of [undefined, "Bearer nope", bearer, `Basic ${bearer}`]) {
      const res = await GET(new NextRequest(url, { headers: authorization ? { authorization } : {} }));
      expect(res.status, String(authorization)).toBe(401);
    }
    expect(touched).not.toHaveBeenCalled();
  });

  it("server actions allow no wildcard origin", async () => {
    const cfg = (await import("../../../next.config")).default;
    const origins = cfg.experimental?.serverActions?.allowedOrigins ?? [];
    expect(origins.some((o) => o.includes("*"))).toBe(false);
  });
});
