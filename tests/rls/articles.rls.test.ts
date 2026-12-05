import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { applyAs, approvedOutlet, articleAs, publish } from "./harness/news";
import { dropOwnedFiles } from "./harness/scam-cleanup";
import { dropAll, ids, socialUsers } from "./harness/social";
import { markVerified } from "./harness/users";

// articles RLS (AC-M4-02, AC-M4-03, AC-M4-05, AC-X-01). Writes only through
// publish_article() by a writer of an approved outlet; no direct insert, update or delete.
let owner: FreshUser, reader: FreshUser, pendingUser: FreshUser, suspendedOwner: FreshUser;
let outlet: string;

beforeAll(async () => {
  [owner, reader, pendingUser, suspendedOwner] = await socialUsers("ao", "ar", "ap", "as");
  outlet = await approvedOutlet(owner);
});
afterAll(async () => {
  await dropOwnedFiles("outlet-docs", [pendingUser]);
  await dropAll([owner, reader, pendingUser, suspendedOwner]);
});

describe("articles", () => {
  it("a writer of an approved outlet publishes; pending, rejected, suspended outlets and non-members cannot", async () => {
    expect((await publish(owner, outlet)).error).toBeNull();
    expect((await publish(reader, outlet)).error?.code).toBe("42501");
    const pending = (await applyAs(pendingUser)).id;
    await admin().from("outlet_members").insert({ outlet_id: pending, user_id: pendingUser.id, role: "owner" });
    expect((await publish(pendingUser, pending)).error?.code).toBe("42501");
    for (const status of ["rejected", "suspended"]) {
      const o = await approvedOutlet(suspendedOwner, status);
      expect((await publish(suspendedOwner, o)).error?.code).toBe("42501");
    }
  });

  it("an unverified member cannot publish", async () => {
    await admin().from("verifications").update({ verified: false }).eq("user_id", owner.id);
    expect((await publish(owner, outlet)).error?.code).toBe("42501");
    await markVerified(owner.id);
  });

  it("title, body and author name are validated", async () => {
    const r = await owner.db.rpc("publish_article", { p_outlet: outlet, p_title: "abc", p_body: "x", p_author_name: "Б", p_sources: [{ label: "a", url: "https://a.mn" }] as never });
    expect(r.error).not.toBeNull();
  });

  it("no direct insert, update or delete; published_at never moves", async () => {
    const id = await articleAs(owner, outlet);
    const row = { outlet_id: outlet, author_id: owner.id, author_name: "Шууд", title: "Шууд оруулах", body: "Шууд оруулах оролдлогын бие хэсэг." };
    expect((await owner.db.from("articles").insert(row)).error?.code).toBe("42501");
    expect((await owner.db.from("articles").update({ title: "Засвар оролдлого" }).eq("id", id)).error?.code).toBe("42501");
    expect((await owner.db.from("articles").update({ published_at: "2020-01-01T00:00:00Z" }).eq("id", id)).error?.code).toBe("42501");
    await owner.db.from("articles").delete().eq("id", id);
    expect((await admin().from("articles").select("id").eq("id", id)).data).toHaveLength(1);
  });

  it("users read published articles; hidden ones only members and staff; anon none", async () => {
    const id = await articleAs(owner, outlet);
    expect(ids((await reader.db.from("articles").select("id").eq("id", id)).data)).toEqual([id]);
    expect((await (await as("anon")).from("articles").select("id").eq("id", id)).data ?? []).toEqual([]);
    const mod = await as("moderator");
    expect((await mod.rpc("moderate_content", { p_target_type: "article", p_target_id: id, p_action: "hide", p_reason: "Шалгаж байна" })).error).toBeNull();
    expect((await reader.db.from("articles").select("id").eq("id", id)).data).toEqual([]);
    expect(ids((await owner.db.from("articles").select("id").eq("id", id)).data)).toEqual([id]);
    expect(ids((await mod.from("articles").select("id").eq("id", id)).data)).toEqual([id]);
    expect((await admin().from("articles").select("status").eq("id", id).single()).data?.status).toBe("hidden");
  });

  it("the articles table has no engagement or boost column (AC-M4-05, AC-X-06)", async () => {
    const { data } = await admin().from("articles").select("*").limit(1);
    const cols = Object.keys(data?.[0] ?? {});
    expect(cols.length).toBeGreaterThan(0);
    for (const c of cols) expect(c).not.toMatch(/like|boost|score|rank|engagement|views|count/);
  });
});
