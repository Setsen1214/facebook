import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, sql } from "./harness/admin";
import { dropUser, freshUser, type FreshUser } from "./harness/fresh";

// user_activity_days owner select (orchestrator decision 1, PDPL): a user reads only their
// own activity days (for the data export); no client insert, update or delete; anon none.
let a: FreshUser, b: FreshUser;
const UB = "(now() at time zone 'Asia/Ulaanbaatar')::date";
const seed = (id: string, offset: number) =>
  sql(`insert into public.user_activity_days (user_id, day) values ('${id}', ${UB} - ${offset}) on conflict do nothing`);

beforeAll(async () => {
  [a, b] = [await freshUser("uada"), await freshUser("uadb")];
  await seed(a.id, 1); await seed(a.id, 2); await seed(b.id, 1);
});
afterAll(async () => { await dropUser(a.id); await dropUser(b.id); });

describe("user_activity_days", () => {
  it("owner reads own rows only", async () => {
    const { data, error } = await a.db.from("user_activity_days").select("user_id, day");
    expect(error).toBeNull();
    expect(data?.length).toBeGreaterThanOrEqual(2);
    expect(data?.every((r) => r.user_id === a.id)).toBe(true);
  });

  it("cannot read another user's rows by filter", async () => {
    const { data } = await a.db.from("user_activity_days").select("day").eq("user_id", b.id);
    expect(data).toEqual([]);
  });

  it("no client insert, update or delete", async () => {
    const ins = await a.db.from("user_activity_days").insert({ user_id: a.id, day: "2020-01-01" });
    expect(ins.error).not.toBeNull();
    await a.db.from("user_activity_days").update({ is_demo: true }).eq("user_id", a.id);
    await a.db.from("user_activity_days").delete().eq("user_id", a.id);
    const rows = await sql<{ n: number; demo: number }>(
      `select count(*)::int as n, count(*) filter (where is_demo)::int as demo from public.user_activity_days where user_id = '${a.id}'`);
    expect(rows[0]?.n).toBeGreaterThanOrEqual(2);
    expect(rows[0]?.demo).toBe(0);
  });

  it("anon reads nothing", async () => {
    const { data } = await anon().from("user_activity_days").select("day");
    expect(data ?? []).toEqual([]);
  });
});
