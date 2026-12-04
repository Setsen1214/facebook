import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as, asAal1 } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUsers } from "./harness/social";

// admin_search_users (T-M2-59, AC-M2-29): admin only at aal2; handle prefix, name
// substring, exact email; wildcards are literal; the email is never returned.
let u: FreshUser;
let handle: string;
const search = async (q: string) => (await as("admin")).rpc("admin_search_users", { p_q: q, p_limit: 51 });

beforeAll(async () => {
  [u] = await socialUsers("as");
  handle = (await admin().from("profiles").select("handle").eq("id", u.id).single()).data!.handle as string;
});
afterAll(() => dropAll([u]));

describe("admin_search_users", () => {
  it("finds by handle prefix and exact email, without returning the email", async () => {
    const byHandle = await search(handle.slice(0, 6));
    expect((byHandle.data ?? []).map((r) => r.id)).toContain(u.id);
    const byEmail = await search(u.email.toUpperCase());
    expect((byEmail.data ?? []).map((r) => r.id)).toEqual([u.id]);
    expect(JSON.stringify(byEmail.data)).not.toContain(u.email);
    const partialEmail = await search(u.email.slice(0, 12) + "@");
    expect((partialEmail.data ?? []).map((r) => r.id)).not.toContain(u.id);
  });

  it("treats % and _ as literal characters", async () => {
    expect((await search("%%")).data).toEqual([]);
  });

  it("is admin only and needs aal2", async () => {
    expect((await (await as("moderator")).rpc("admin_search_users", { p_q: handle })).error?.code).toBe("42501");
    expect((await (await asAal1("admin")).rpc("admin_search_users", { p_q: handle })).error?.code).toBe("42501");
    expect((await u.db.rpc("admin_search_users", { p_q: handle })).error?.code).toBe("42501");
  });
});
