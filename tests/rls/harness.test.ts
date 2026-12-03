import { describe, expect, it } from "vitest";
import { as, claims, tokenFor } from "./harness/as";
import { ensureAllUsers, PERSONAS } from "./harness/users";

describe("RLS harness (AC-M0-08)", () => {
  it("creates every persona as a confirmed auth user", async () => {
    const users = await ensureAllUsers();
    expect(users.map((u) => u.persona)).toEqual([...PERSONAS]);
    expect(new Set(users.map((u) => u.id)).size).toBe(PERSONAS.length);
  });

  it("signs every persona in with a real authenticated JWT", async () => {
    const users = await ensureAllUsers();
    for (const user of users) {
      const jwt = claims(await tokenFor(user.persona));
      expect(jwt.role).toBe("authenticated");
      expect(jwt.sub).toBe(user.id);
    }
  });

  it("as(actor) returns a client that the database sees as that actor", async () => {
    const asUser = await as("user_main");
    const { data: user } = await asUser.auth.getUser(await tokenFor("user_main"));
    expect(user.user?.email).toContain("rls.user-main@");
    const asAnon = await as("anon");
    const { error } = await asAnon.from("feature_flags").select("name");
    expect(error?.code).toBe("42501");
  });
});
