import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";

// Launch fix M3: a direct PostgREST insert is limited in the DB like the service path
// (post: 20 per hour per user). Over the limit: SQLSTATE PT429 (HTTP 429). Service role is not limited.
let u: FreshUser;

beforeAll(async () => {
  u = await socialUser("dbrl");
});
afterAll(async () => {
  await admin().from("rate_limits").delete().like("key", `%:${u.id}`);
  await dropAll([u]);
});

describe("DB insert rate limits", () => {
  it("refuses the 21st direct post in the window with PT429", async () => {
    for (let i = 0; i < 20; i += 1) {
      const { error } = await u.db.from("posts").insert({ author_id: u.id, body: `Шууд нийтлэл ${i}` });
      expect(error).toBeNull();
    }
    const over = await u.db.from("posts").insert({ author_id: u.id, body: "Хэтэрсэн нийтлэл" });
    expect(over.error?.code).toBe("PT429");
    expect(over.error?.message).toBe("rate_limited");
  });

  it("does not limit the service role (seeds, system jobs)", async () => {
    const { error } = await admin().from("posts").insert({ author_id: u.id, body: "Системийн нийтлэл" });
    expect(error).toBeNull();
  });

  it("a refused insert leaves no row", async () => {
    const { count } = await admin().from("posts").select("id", { count: "exact", head: true }).eq("author_id", u.id);
    expect(count).toBe(21);
  });
});
