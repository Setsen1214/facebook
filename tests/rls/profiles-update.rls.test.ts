import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUsers } from "./harness/social";

// Profile edit (AC-M2-01): owner edits name, bio, city, avatar; others cannot; handle is
// unique and immutable by the user.
let a: FreshUser, b: FreshUser;

beforeAll(async () => {
  [a, b] = await socialUsers("pa", "pb");
});
afterAll(() => dropAll([a, b]));

describe("profile edit", () => {
  it("owner saves display name, bio, city and avatar path", async () => {
    const avatar = `${a.id}/00000000-0000-4000-8000-000000000000.webp`;
    const { data, error } = await a.db.from("profiles")
      .update({ display_name: "Шинэ нэр", bio: "Танилцуулга", city: "Дархан", avatar_path: avatar })
      .eq("id", a.id).select("display_name, bio, city, avatar_path").single();
    expect(error).toBeNull();
    expect(data).toEqual({ display_name: "Шинэ нэр", bio: "Танилцуулга", city: "Дархан", avatar_path: avatar });
  });

  it("another user cannot edit the profile", async () => {
    const { data } = await b.db.from("profiles").update({ bio: "hacked" }).eq("id", a.id).select("id");
    expect(data).toEqual([]);
    expect((await admin().from("profiles").select("bio").eq("id", a.id).single()).data?.bio).not.toBe("hacked");
  });

  it("handle cannot be changed by the owner", async () => {
    const { error } = await a.db.from("profiles").update({ handle: "new_handle_x" }).eq("id", a.id);
    expect(error?.code).toBe("42501");
  });

  it("handles are unique", async () => {
    const handleA = (await admin().from("profiles").select("handle").eq("id", a.id).single()).data!.handle;
    const { error } = await admin().from("profiles").update({ handle: handleA }).eq("id", b.id);
    expect(error?.code).toBe("23505");
  });

  it("bio over 300 characters is rejected", async () => {
    const { error } = await a.db.from("profiles").update({ bio: "x".repeat(301) }).eq("id", a.id);
    expect(error).not.toBeNull();
  });
});
