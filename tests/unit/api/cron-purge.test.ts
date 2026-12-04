import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const bearer = "unit-cron-bearer";
vi.mock("@/config/env", () => ({ getEnv: () => ({ CRON_SECRET: bearer, ID_IMAGE_MAX_AGE_DAYS: 7 }) }));
const removeFolder = vi.fn();
vi.mock("@/server/db/storage", () => ({ ID_DOCS_BUCKET: "id-docs", removeFolder: (...a: unknown[]) => removeFolder(...a) }));

type Call = { op: string; args: unknown[] }[];
const chains: Call[] = [];
let results: unknown[] = [];

/** Thenable query builder that records each chain and resolves the next canned result. */
function builder(): unknown {
  const calls: Call = [];
  chains.push(calls);
  const b: Record<string, unknown> = {};
  for (const op of ["update", "select", "eq", "neq", "lt", "is", "order", "limit"]) {
    b[op] = (...args: unknown[]) => (calls.push({ op, args }), b);
  }
  b.then = (resolve: (v: unknown) => void) => resolve(results.shift() ?? { data: null, error: null });
  return b;
}
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ from: () => builder() }) }));
const { purgeIdImages } = await import("@/server/services/cron-purge-id-images.service");
const { GET } = await import("@/app/api/cron/purge-id-images/route");

const NOW = new Date("2026-12-10T00:00:00Z");

// AC-M1-39.
describe("purge-id-images cron", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chains.length = 0;
    removeFolder.mockResolvedValue(true);
  });

  it("rejects calls without the bearer secret", async () => {
    expect((await GET(new NextRequest("https://x/api/cron/purge-id-images"))).status).toBe(401);
    const wrong = new NextRequest("https://x/api/cron/purge-id-images", { headers: { authorization: "Bearer nope" } });
    expect((await GET(wrong)).status).toBe(401);
  });

  it("expires old pending requests and deletes the folders of finished ones", async () => {
    results = [
      { data: [{ id: "e1" }], error: null },
      { data: [{ id: "r1", user_id: "u1" }, { id: "r2", user_id: "u2" }], error: null },
      { error: null },
      { error: null },
    ];
    removeFolder.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const res = await purgeIdImages(NOW);
    expect(res).toEqual({ ok: true, data: { expired: 1, purged: 1, failed: 1 } });
    const expire = chains[0]!;
    expect(expire.find((c) => c.op === "update")?.args[0]).toMatchObject({ status: "expired", front_path: null, selfie_path: null });
    expect(expire.find((c) => c.op === "lt")?.args).toEqual(["created_at", "2026-12-03T00:00:00.000Z"]);
    expect(removeFolder).toHaveBeenNthCalledWith(1, expect.anything(), "id-docs", "u1/r1");
    expect(removeFolder).toHaveBeenNthCalledWith(2, expect.anything(), "id-docs", "u2/r2");
    expect(chains).toHaveLength(3); // only r1 gets the purge mark
  });

  it("returns the counts through the route with the bearer secret", async () => {
    results = [{ data: [], error: null }, { data: [], error: null }];
    const req = new NextRequest("https://x/api/cron/purge-id-images", { headers: { authorization: `Bearer ${bearer}` } });
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ expired: 0, purged: 0, failed: 0 });
  });
});
