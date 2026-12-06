import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "./harness/admin";
import { clearDemo, demoTotal, seedDemo } from "./harness/demo";
import { EXPECTED } from "../../supabase/seed/lib/counts";

// Demo seed (T-M6-23; AC-M6-15, AC-M6-18, AC-M6-19, AC-M6-21): counts by SQL, every row
// is_demo, refuses to double-seed, demo accounts cannot log in, teen flag stays off.
let hadDemo = false;
const one = async (q: string) => Number(Object.values((await sql(q))[0] ?? {})[0]);

beforeAll(async () => {
  hadDemo = (await demoTotal()) > 0;
  if (!hadDemo) expect(await seedDemo()).toBe(0);
}, 180_000);
afterAll(async () => { if (!hadDemo) await clearDemo(); }, 180_000);

describe("seed:demo", () => {
  it("creates the Part 10 counts (SQL check)", async () => {
    expect(await one("select count(*) from profiles where is_demo and space = 'main'")).toBe(30);
    expect(await one("select count(*) from profiles where is_demo and space = 'teen'")).toBe(8);
    for (const [t, n] of Object.entries(EXPECTED)) expect(await one(`select count(*) from public.${t} where is_demo`), t).toBe(n);
    expect(await one("select count(*) from comments where is_demo")).toBeGreaterThan(100);
    expect(await one("select count(*) from likes l join posts p on p.id = l.target_id where p.is_demo")).toBeGreaterThan(100);
    expect(await one("select count(*) from reviews where is_demo")).toBeGreaterThan(10);
    expect(await one("select count(*) from scam_reports where is_demo and status = 'upheld'")).toBe(3);
    expect(await one("select count(*) from article_corrections c join articles a on a.id = c.article_id where a.is_demo")).toBe(1);
    expect(await one("select count(*) from article_sources s join articles a on a.id = s.article_id where a.is_demo")).toBeGreaterThanOrEqual(30);
    expect(await one("select count(*) from parent_links where is_demo and status = 'approved'")).toBe(8);
    expect(await one("select count(*) from trust_scores t join listings l on l.seller_id = t.user_id where l.is_demo")).toBeGreaterThan(0);
  });

  it("at least one context note is shown (raters in both clusters)", async () => {
    expect(await one("select count(*) from context_notes where is_demo and public.note_bridge_status(id) = 'shown'")).toBeGreaterThan(0);
  });

  it("content is Mongolian Cyrillic and every demo user is is_demo", async () => {
    expect(await one("select count(*) from posts where is_demo and body !~ '[А-Яа-яӨөҮү]'")).toBe(0);
    expect(await one("select count(*) from listings where is_demo and price_mnt <= 0")).toBe(0);
    expect(await one(`select count(*) from posts p join profiles a on a.id = p.author_id where p.is_demo and not a.is_demo`)).toBe(0);
    expect(await one(`select count(*) from teen_posts t join profiles a on a.id = t.author_id where t.is_demo and not a.is_demo`)).toBe(0);
  });

  it("demo accounts use @demo.invalid, are banned and cannot log in", async () => {
    expect(await one(`select count(*) from auth.users u join profiles p on p.id = u.id where p.is_demo and u.email not like '%@demo.invalid'`)).toBe(0);
    expect(await one(`select count(*) from auth.users where email like '%@demo.invalid' and (banned_until is null or banned_until < now() + interval '50 years')`)).toBe(0);
  });

  it("refuses to double-seed: a second run changes nothing", async () => {
    const before = await demoTotal();
    const lines: string[] = [];
    expect(await seedDemo((l) => lines.push(l))).toBe(0);
    expect(lines.join("\n")).toMatch(/already present/);
    expect(await demoTotal()).toBe(before);
  });

  it("leaves the teen space flag off and stores only generated PNG images", async () => {
    expect(await one("select count(*) from feature_flags where name = 'teen_space' and enabled")).toBe(0);
    expect(await one(`select count(*) from storage.objects o join profiles p on split_part(o.name, '/', 1) = p.id::text
      where o.bucket_id = 'avatars' and p.is_demo and o.metadata ->> 'mimetype' <> 'image/png'`)).toBe(0);
    expect(await one(`select count(*) from storage.objects o join profiles p on split_part(o.name, '/', 1) = p.id::text
      where o.bucket_id = 'avatars' and p.is_demo`)).toBe(30 + 10);
  });
});
