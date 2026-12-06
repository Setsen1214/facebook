import { beforeAll, describe, expect, it } from "vitest";
import { admin, sql } from "./harness/admin";
import { as } from "./harness/as";
import { ensureAllUsers, type Persona } from "./harness/users";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

// consents RLS (spec data 3, spec 6.1, AC-M1-22, AC-X-01).
const ids = {} as Record<Persona, string>;

beforeAll(async () => {
  for (const u of await ensureAllUsers()) ids[u.persona] = u.id;
});

describe("consents", () => {
  it("signup logged terms, privacy and cross_border with versions", async () => {
    const { data } = await (await as("user_main")).from("consents").select("kind, version, granted_at");
    const kinds = (data ?? []).map((r) => r.kind);
    expect(kinds).toEqual(expect.arrayContaining(["terms", "privacy", "cross_border"]));
    for (const row of data ?? []) {
      expect(row.version).toBeTruthy();
      expect(row.granted_at).toBeTruthy();
    }
  });

  it("owner inserts an own consent row", async () => {
    const db = await as("user_main");
    const { error } = await db.from("consents").insert({ user_id: ids.user_main, kind: "id_verification", version: CONSENT_VERSIONS.id_verification });
    expect(error).toBeNull();
  });

  it("a user cannot insert a consent for someone else", async () => {
    const db = await as("user_main");
    const { error } = await db.from("consents").insert({ user_id: ids.parent, kind: "terms", version: CONSENT_VERSIONS.terms });
    expect(error?.code).toBe("42501");
  });

  it("a client cannot set granted_at", async () => {
    const db = await as("user_main");
    const { error } = await db
      .from("consents")
      .insert({ user_id: ids.user_main, kind: "terms", version: CONSENT_VERSIONS.terms, granted_at: "2000-01-01T00:00:00Z" });
    expect(error?.code).toBe("42501");
  });

  it("rejects an old or invented version, also from the service role (launch fix N3)", async () => {
    const db = await as("user_main");
    const own = await db.from("consents").insert({ user_id: ids.user_main, kind: "id_verification", version: "1999-old" });
    expect(own.error?.message).toContain("consent_version_invalid");
    const svc = await admin().from("consents").insert({ user_id: ids.user_main, kind: "terms", version: CONSENT_VERSIONS.privacy + "-x" });
    expect(svc.error?.message).toContain("consent_version_invalid");
  });

  it("consent_versions is not readable or writable by clients (launch fix N3)", async () => {
    for (const db of [await as("user_main"), await as("moderator")]) {
      expect((await db.from("consent_versions").select("kind")).error?.code).toBe("42501");
      expect((await db.from("consent_versions").update({ version: "x" }).eq("kind", "terms")).error?.code).toBe("42501");
    }
  });

  it("other users and moderators cannot read someone's consents", async () => {
    for (const actor of ["parent", "moderator"] as const) {
      const { data } = await (await as(actor)).from("consents").select("user_id").eq("user_id", ids.user_main);
      expect(data).toEqual([]);
    }
  });

  it("admin reads every user's consents", async () => {
    const { data } = await (await as("admin")).from("consents").select("user_id").eq("user_id", ids.user_main);
    expect(data?.length).toBeGreaterThan(0);
  });

  it("anon has no access", async () => {
    const { error } = await (await as("anon")).from("consents").select("id");
    expect(error?.code).toBe("42501");
  });

  it("rows cannot be updated or deleted by clients", async () => {
    for (const actor of ["user_main", "admin"] as const) {
      const db = await as(actor);
      const upd = await db.from("consents").update({ version: "x" }).eq("user_id", ids.user_main);
      expect(upd.error?.code).toBe("42501");
      const del = await db.from("consents").delete().eq("user_id", ids.user_main);
      expect(del.error?.code).toBe("42501");
    }
  });

  it("has no IP address column", async () => {
    const rows = await sql<{ column_name: string }>(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'consents'",
    );
    const names = rows.map((r) => r.column_name);
    expect(names).toEqual(expect.arrayContaining(["user_id", "kind", "version", "granted_at"]));
    expect(names.filter((n) => /ip|addr/i.test(n))).toEqual([]);
  });

  it("service role cleanup works (anonymization path)", async () => {
    const { error } = await admin().from("consents").delete().eq("user_id", ids.user_main).eq("kind", "id_verification");
    expect(error).toBeNull();
  });
});
