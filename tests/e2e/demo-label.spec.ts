import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin } from "../rls/harness/admin";
import { dropUser } from "../rls/harness/fresh";
import { seedListing } from "./helpers/market";
import { seedArticle, seedOutlet } from "./helpers/news";
import { anonChecker } from "./helpers/scam";
import { mainUser, seedPosts, signIn, type E2eUser } from "./helpers/social";
import { approvedTeen, befriend, signInTeen, teenFlagOn } from "./helpers/teen";

// T-M6-25 (AC-M6-16): demo users, posts, listings, outlets, articles, scam entries and
// teen posts show a visible "Demo" label; real content does not. Fixtures are marked
// is_demo here (not the full seed) and removed afterwards, so no demo rows leak.
const DEMO = "Demo";
const made: string[] = [];
let scamId: string | null = null;
const markDemo = (table: "profiles" | "posts" | "listings" | "outlets" | "articles" | "teen_posts", col: string, id: string) =>
  admin().from(table).update({ is_demo: true }).eq(col, id);

// Launch fix M5: demo rows show only while `demo_content` is on (off by default). Both
// projects run this spec in parallel, so it only switches the flag on; teen-flag-off.spec.ts
// (runs last) switches it off again.
test.beforeAll(async () => {
  await admin().from("feature_flags").update({ enabled: true }).eq("name", "demo_content");
});
test.afterAll(async () => {
  if (scamId) await admin().from("scam_reports").delete().eq("id", scamId);
  for (const id of made) await dropUser(id);
});

test("Main: profile, post, listing, outlet, article and scam entry carry the Demo label", async ({ page, browser }) => {
  const [demo, viewer]: [E2eUser, E2eUser] = await Promise.all([mainUser("dmo"), mainUser("dmv")]);
  made.push(demo.id, viewer.id);
  await markDemo("profiles", "id", demo.id);
  const body = `Демо пост ${randomUUID().slice(0, 6)}`;
  await seedPosts(demo.id, [body]);
  await admin().from("posts").update({ is_demo: true }).eq("author_id", demo.id);
  const listing = await seedListing(demo.id, { title: "Демо зар туршилт" });
  await markDemo("listings", "id", listing);
  const outlet = await seedOutlet(demo.id, "Демо хэвлэл туршилт");
  await markDemo("outlets", "id", outlet.id);
  const article = await seedArticle(outlet.id, demo.id, "Демо мэдээ туршилтын гарчиг");
  await markDemo("articles", "id", article);
  const username = `demo_scam_${randomUUID().slice(0, 6)}`;
  const { data } = await admin().from("scam_reports").insert({
    reporter_id: viewer.id, subject_kind: "username", subject_username: username, scam_type: "other",
    description: "Демо залилангийн гомдол, туршилтын зориулалттай.", status: "upheld", decided_at: new Date().toISOString(), is_demo: true,
  }).select("id").single();
  scamId = data!.id;

  await signIn(page, viewer);
  await page.goto(`/u/${demo.handle}`);
  await expect(page.locator("#profile-name").getByTestId("demo-badge")).toHaveText(DEMO);
  await expect(page.getByTestId("post-card").filter({ hasText: body }).getByTestId("demo-badge")).toBeVisible();
  await page.goto(`/u/${viewer.handle}`);
  await expect(page.locator("#profile-name")).toBeVisible();
  await expect(page.getByTestId("demo-badge")).toHaveCount(0);
  for (const path of [`/market/${listing}`, `/news/a/${article}`, `/news/o/${outlet.slug}`]) {
    await page.goto(path);
    await expect(page.getByText(DEMO, { exact: true }).first(), path).toBeVisible();
  }
  const anon = await anonChecker(browser);
  await anon.search(username);
  await expect(anon.page.getByTestId("demo-badge")).toBeVisible();
  await anon.close();
});

test("Teen: a demo teen post carries the Demo label", async ({ page }) => {
  await teenFlagOn();
  const [{ teen: a, parent: pa }, { teen: b, parent: pb }] = await Promise.all([approvedTeen("dta"), approvedTeen("dtb")]);
  made.push(a.id, b.id, pa.id, pb.id);
  await befriend(a.id, b.id);
  const body = `Демо өсвөр пост ${randomUUID().slice(0, 6)}`;
  const { data } = await admin().from("teen_posts").insert({ author_id: b.id, kind: "hobby", body, status: "visible" }).select("id").single();
  await markDemo("teen_posts", "id", data!.id);
  await signInTeen(page, a);
  await expect(page.locator("article").filter({ hasText: body }).getByTestId("demo-badge")).toBeVisible();
});
