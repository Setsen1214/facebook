import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, sql } from "./harness/admin";
import { demoDb, demoTotal, seedDemo } from "./harness/demo";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUser } from "./harness/social";
import { clearDemo } from "../../supabase/seed/demo-clear";

// Demo clear (T-M6-24, AC-M6-20): removes every is_demo row, the demo accounts and the
// storage objects the seed made; real rows stay; a second run reports 0. If demo data was
// there before the test, it is seeded again afterwards.
let hadDemo = false, real: FreshUser, realPost: string, demoUsers: string[] = [];
const one = async (q: string) => Number(Object.values((await sql(q))[0] ?? {})[0]);

beforeAll(async () => {
  hadDemo = (await demoTotal()) > 0;
  if (!hadDemo) expect(await seedDemo()).toBe(0);
  real = await socialUser("clr");
  realPost = await postAs(real, "Жинхэнэ хэрэглэгчийн пост");
  const demoPost = (await admin().from("posts").select("id").eq("is_demo", true).limit(1).single()).data!.id;
  await real.db.from("likes").insert({ user_id: real.id, target_type: "post", target_id: demoPost });
  demoUsers = ((await admin().from("profiles").select("id").eq("is_demo", true)).data ?? []).map((p) => p.id);
}, 180_000);
afterAll(async () => {
  await dropAll([real]);
  if (hadDemo) await seedDemo();
}, 180_000);

describe("seed:demo:clear", () => {
  it("removes all demo rows, accounts and files; real rows stay; second run is 0", async () => {
    expect(demoUsers.length).toBe(38);
    const first = await clearDemo(demoDb());
    expect(first.rows).toBeGreaterThan(500);
    expect(first.files).toBeGreaterThanOrEqual(85);
    expect(first.accounts).toBe(38);
    expect(await demoTotal()).toBe(0);
    expect(await one("select count(*) from auth.users where email like '%@demo.invalid'")).toBe(0);
    const list = demoUsers.map((id) => `'${id}'`).join(",");
    expect(await one(`select count(*) from storage.objects where split_part(name, '/', 1) in (${list}) or split_part(name, '/', 2) in (${list})`)).toBe(0);
    expect(await one(`select count(*) from note_rater_clusters where rater_id in (${list})`)).toBe(0);
    expect(await one(`select count(*) from likes where user_id = '${real.id}'`)).toBe(0);
    expect(await one(`select count(*) from posts where id = '${realPost}' and status = 'visible'`)).toBe(1);
    expect(await one(`select count(*) from profiles where id = '${real.id}'`)).toBe(1);
    expect(await clearDemo(demoDb())).toEqual({ rows: 0, files: 0, accounts: 0 });
  });
});
