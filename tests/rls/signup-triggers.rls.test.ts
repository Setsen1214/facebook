import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, anon } from "./harness/admin";
import { withTeenSignup } from "./harness/teen-flag";
import { CONSENTS } from "./harness/users";

// Signup trigger + birthdate guard (spec data 10.6, AC-M1-01, AC-M1-03, AC-M1-22).
const created: string[] = [];
const PASSWORD = "Signup-trigger-local-1!";
const email = () => `rls.signup.${randomUUID().slice(0, 8)}@example.test`;

/** Today's date in Asia/Ulaanbaatar shifted by whole years and days, as YYYY-MM-DD. */
function ubDate(yearsAgo: number, plusDays = 0): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date());
  const [y = 0, m = 1, d = 1] = today.split("-").map(Number);
  const date = new Date(Date.UTC(y - yearsAgo, m - 1, d + plusDays));
  return date.toISOString().slice(0, 10);
}

async function create(meta: Record<string, unknown>) {
  const res = await admin().auth.admin.createUser({ email: email(), password: PASSWORD, email_confirm: true, user_metadata: meta });
  if (res.data.user) created.push(res.data.user.id);
  return res;
}

const base = (birthdate: string) => ({ display_name: "Signup test", birthdate, consents: CONSENTS });

afterAll(async () => {
  for (const id of created) {
    await admin().auth.admin.deleteUser(id);
    await admin().from("profiles").delete().eq("id", id);
    await admin().from("consents").delete().eq("user_id", id);
  }
});

describe("signup trigger", () => {
  it("creates profile, private row, user role and three consents", async () => {
    const { data, error } = await create({ ...base(ubDate(30)), ref_source: "campaign-1" });
    expect(error).toBeNull();
    const id = data.user!.id;
    const profile = await admin().from("profiles").select("space, status, display_name").eq("id", id).single();
    expect(profile.data).toEqual({ space: "main", status: "active", display_name: "Signup test" });
    const priv = await admin().from("profile_private").select("birthdate, ref_source").eq("user_id", id).single();
    expect(priv.data).toEqual({ birthdate: ubDate(30), ref_source: "campaign-1" });
    const role = await admin().from("user_roles").select("role").eq("user_id", id).single();
    expect(role.data?.role).toBe("user");
    const consents = await admin().from("consents").select("kind, version").eq("user_id", id);
    expect(consents.data?.map((c) => c.kind).sort()).toEqual(["cross_border", "privacy", "terms"]);
  });

  it("puts ages 13-15 in the teen space and 16 in main (teen_space on)", async () => {
    const teen = await withTeenSignup(() => create(base(ubDate(13))));
    const main = await create(base(ubDate(16)));
    const rows = await admin().from("profiles").select("id, space").in("id", [teen.data.user!.id, main.data.user!.id]);
    const space = Object.fromEntries((rows.data ?? []).map((r) => [r.id, r.space]));
    expect(space[teen.data.user!.id]).toBe("teen");
    expect(space[main.data.user!.id]).toBe("main");
  });

  it("drops a malformed ref_source", async () => {
    const { data } = await create({ ...base(ubDate(20)), ref_source: "BAD slug!" });
    const priv = await admin().from("profile_private").select("ref_source").eq("user_id", data.user!.id).single();
    expect(priv.data?.ref_source).toBeNull();
  });

  it("rejects a birthdate one day short of 13 (Ulaanbaatar date) and creates nothing", async () => {
    const mail = email();
    const res = await admin().auth.admin.createUser({ email: mail, password: PASSWORD, email_confirm: true, user_metadata: base(ubDate(13, 1)) });
    expect(res.error).not.toBeNull();
    const list = await admin().auth.admin.listUsers({ page: 1, perPage: 1000 });
    expect(list.data.users.some((u) => u.email === mail)).toBe(false);
  });

  it("rejects an under-13 signup made directly against the public auth API", async () => {
    const mail = email();
    const res = await anon().auth.signUp({ email: mail, password: PASSWORD, options: { data: base(ubDate(10)) } });
    expect(res.error).not.toBeNull();
    const list = await admin().auth.admin.listUsers({ page: 1, perPage: 1000 });
    expect(list.data.users.some((u) => u.email === mail)).toBe(false);
  });

  it("rejects a missing birthdate and a too-short display name", async () => {
    expect((await create({ display_name: "No birthdate", consents: CONSENTS })).error).not.toBeNull();
    expect((await create({ ...base(ubDate(30)), display_name: "x" })).error).not.toBeNull();
  });
});
