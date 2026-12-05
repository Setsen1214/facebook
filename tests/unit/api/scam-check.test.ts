import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCursor } from "@/lib/cursor";

vi.mock("server-only", () => ({}));
const checkScam = vi.fn();
const listListings = vi.fn();
const logs: unknown[] = [];
vi.mock("@/server/services/scam.service", () => ({ checkScam: (...a: unknown[]) => checkScam(...a) }));
vi.mock("@/server/services/listings-query.service", () => ({ listListings: (...a: unknown[]) => listListings(...a) }));
vi.mock("@/lib/logger", () => ({ logger: { error: (...a: unknown[]) => logs.push(a) } }));
const scamRoute = await import("@/app/api/scam-check/route");
const listingsRoute = await import("@/app/api/listings/route");

const get = (path: string, ip = "203.0.113.7") => new Request(`http://localhost:3100/api/${path}`, { headers: { "x-forwarded-for": ip } });
const answer = { ok: true, data: { matches: [], disclaimer: "d" } };

// AC-M3-12 (query kinds), AC-M3-17 (public, rate limited), AC-M3-03 (listing filters).
describe("GET /api/scam-check", () => {
  beforeEach(() => {
    checkScam.mockReset().mockResolvedValue(answer);
    logs.length = 0;
  });

  it("passes the query and caller IP; never cached", async () => {
    const res = await scamRoute.GET(get("scam-check?q=%2B976%209911%202233"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(checkScam).toHaveBeenCalledWith("+976 9911 2233", "203.0.113.7");
  });

  it("a missing or short query is 400 and the service is not called", async () => {
    expect((await scamRoute.GET(get("scam-check"))).status).toBe(400);
    expect((await scamRoute.GET(get("scam-check?q=ab"))).status).toBe(400);
    expect(checkScam).not.toHaveBeenCalled();
  });

  it("rate limited is 429 with Retry-After", async () => {
    checkScam.mockResolvedValue({ ok: false, error: { code: "RATE_LIMITED", message: "x", retryAfterSec: 20 } });
    const res = await scamRoute.GET(get("scam-check?q=bat"));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("20");
  });

  it("a failure is 500 and the phone query is not logged", async () => {
    checkScam.mockRejectedValue(new Error("boom 99112233"));
    expect((await scamRoute.GET(get("scam-check?q=99112233"))).status).toBe(500);
    expect(JSON.stringify(logs)).not.toContain("99112233");
  });
});

describe("GET /api/listings", () => {
  beforeEach(() => listListings.mockReset().mockResolvedValue({ ok: true, data: { items: [], nextCursor: null } }));

  it("parses filters and the cursor; limit clamped", async () => {
    const id = "99999999-9999-4999-8999-000000000001";
    const cursor = encodeCursor({ n: 500, ts: "2026-12-05T00:00:00Z", id });
    await listingsRoute.GET(get(`listings?q=bike&minPrice=100&maxPrice=900&sort=price_asc&cursor=${cursor}&limit=99`));
    expect(listListings).toHaveBeenCalledWith(expect.objectContaining({
      q: "bike", minPrice: 100, maxPrice: 900, sort: "price_asc", limit: 20, cursor: { n: 500, ts: "2026-12-05T00:00:00Z", id },
    }));
  });

  it("bad filters are 400", async () => {
    expect((await listingsRoute.GET(get("listings?minPrice=9&maxPrice=1"))).status).toBe(400);
    expect((await listingsRoute.GET(get("listings?condition=broken"))).status).toBe(400);
    expect(listListings).not.toHaveBeenCalled();
  });
});
