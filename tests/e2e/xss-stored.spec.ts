import { expect, test, type Page } from "@playwright/test";
import { admin } from "../rls/harness/admin";
import { seedListing } from "./helpers/market";
import { seedArticle, seedOutlet } from "./helpers/news";
import { mainUser, seedPosts, signIn } from "./helpers/social";
import { approvedTeen, signInTeen, teenFlagOn } from "./helpers/teen";

// T-M6-13 (AC-M6-08): stored payloads in post, comment, bio, display name, listing, article,
// note, message and teen group name render as inert text: no handler runs, no element is
// created from them, and the literal text is shown. The CSP would also block them; this
// checks React escaping first (the payload has no nonce either way).
const P = (tag: string) => (tag === "SCR" ? `<script>__xss=1</script>${tag}` : `<img src=x onerror=__xss=1>${tag}`);

async function expectInert(page: Page, tag: string) {
  await expect(page.getByText(P(tag)).first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: string }).__xss)).toBeUndefined();
  expect(await page.locator('img[src="x"], script:not([src]):not([nonce])').count()).toBe(0);
}

test("main network: post, comment, bio, display name, listing, message", async ({ page }) => {
  const [author, viewer] = await Promise.all([mainUser("xa"), mainUser("xv")]);
  page.on("dialog", () => { throw new Error("dialog opened"); });
  await admin().from("profiles").update({ display_name: P("NAME"), bio: P("BIO") }).eq("id", author.id);
  await seedPosts(author.id, [P("SCR"), P("POST")]);
  const post = (await admin().from("posts").select("id").eq("author_id", author.id).eq("body", P("POST")).single()).data!.id;
  await admin().from("comments").insert({ post_id: post, author_id: author.id, body: P("CMT") });
  const listing = await seedListing(author.id, { title: P("LST") });
  await signIn(page, viewer);

  await page.goto(`/u/${author.handle}`);
  await expectInert(page, "NAME");
  await expectInert(page, "BIO");
  await expectInert(page, "POST");
  await expectInert(page, "SCR");
  const card = page.getByTestId("post-card").filter({ hasText: "POST" }).first();
  await card.getByRole("button", { name: /Сэтгэгдэл/ }).click();
  await expectInert(page, "CMT");
  await page.goto(`/market/${listing}`);
  await expectInert(page, "LST");

  const conv = (await admin().from("conversations").insert({ user_lo: author.id < viewer.id ? author.id : viewer.id,
    user_hi: author.id < viewer.id ? viewer.id : author.id, kind: "main", created_by: author.id }).select("id").single()).data!.id;
  await admin().from("messages").insert({ conversation_id: conv, sender_id: author.id, body: P("MSG") });
  await page.goto(`/messages/${conv}`);
  await expectInert(page, "MSG");
});

test("news: article title and body, context note", async ({ page }) => {
  const [owner, writer, viewer] = await Promise.all([mainUser("xo"), mainUser("xw"), mainUser("xr")]);
  const outlet = await seedOutlet(owner.id, "XSS Мэдээ");
  const article = await seedArticle(outlet.id, owner.id, P("ART"));
  await admin().from("context_notes").insert({ article_id: article, author_id: writer.id, body: P("NOTE") });
  await signIn(page, viewer);
  await page.goto(`/news/a/${article}`);
  await expectInert(page, "ART");
  await expectInert(page, "NOTE");
});

test("teen space: group name", async ({ page }) => {
  await teenFlagOn();
  const { teen } = await approvedTeen("xt");
  await admin().from("teen_groups").insert({ name: P("GRP"), kind: "hobby", created_by: teen.id, status: "active" });
  await signInTeen(page, teen);
  await page.goto("/teen/groups");
  await expectInert(page, "GRP");
});
