import { expect, test, type Page } from "@playwright/test";
import { LINK_REL } from "@/lib/linkify";
import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { verificationCopy } from "@/lib/i18n/copy/verification";
import { admin } from "../rls/harness/admin";
import { photo } from "./helpers/verification";
import { mainUser, seedPosts, signIn } from "./helpers/social";

// AC-M2-04..09, AC-M2-28, AC-M1-29: create with kind and image, text-only rendering,
// hashtag and link, like, comment and one reply level, repost and "unavailable".

const composer = (page: Page) => page.getByRole("textbox", { name: feedCopy.composerLabel });
const card = (page: Page, text: string) => page.getByTestId("post-card").filter({ hasText: text }).first();

test("a post renders user HTML as text; kind tag, hashtag, link and image work", async ({ page }) => {
  const user = await mainUser("post");
  await signIn(page, user);
  const tag = `тест${user.id.slice(0, 4)}`;
  const body = `<script>window.__xss=1</script><img src=x onerror="window.__xss=2"> #${tag} https://example.com/a`;
  await composer(page).fill(body);
  await page.getByLabel(feedCopy.postKind).selectOption("supplier");
  await page.getByLabel(new RegExp(feedCopy.addImage)).setInputFiles(await photo("post.png"));
  await expect(page.getByRole("img", { name: t(feedCopy.imagePreview, { n: 1 }) })).toBeVisible();
  await expect(page.getByText(feedCopy.uploading)).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: feedCopy.publish, exact: true }).click();

  const post = card(page, "<script>");
  await expect(post).toContainText(`<script>window.__xss=1</script><img src=x onerror="window.__xss=2">`);
  await expect(post.getByTestId("post-kind")).toContainText(feedCopy.kinds.supplier);
  await expect(post.getByRole("link", { name: `#${tag}` })).toHaveAttribute("href", `/search?q=${encodeURIComponent(`#${tag}`)}&type=posts`);
  await expect(post.getByRole("link", { name: "https://example.com/a" })).toHaveAttribute("rel", LINK_REL);
  await expect(post.getByRole("img", { name: t(feedCopy.imageAlt, { n: 1 }) })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  await page.reload();
  await expect(card(page, "<script>")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
});

test("like toggles once per user; comment and one reply level", async ({ page }) => {
  const user = await mainUser("like");
  const text = `like-me ${user.id.slice(0, 6)}`;
  await seedPosts(user.id, [text]);
  await signIn(page, user);
  const post = card(page, text);
  const like = post.getByRole("button", { name: feedCopy.like });
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(post.getByTestId("like-count")).toHaveText("1");
  await page.reload();
  await expect(card(page, text).getByTestId("like-count")).toHaveText("1");

  await card(page, text).getByRole("button", { name: /Сэтгэгдэл/ }).click();
  const comments = card(page, text).getByRole("region", { name: feedCopy.commentsTitle });
  await comments.getByRole("textbox", { name: feedCopy.commentPlaceholder }).fill("эхний сэтгэгдэл");
  await comments.getByRole("button", { name: feedCopy.send }).click();
  const first = comments.getByTestId("comment").filter({ hasText: "эхний сэтгэгдэл" }).first();
  await first.getByRole("button", { name: feedCopy.reply }).click();
  await first.getByRole("textbox").fill("хариулт");
  await first.getByRole("button", { name: feedCopy.send }).click();
  const reply = first.getByTestId("comment").filter({ hasText: "хариулт" });
  await expect(reply).toBeVisible();
  await expect(reply.getByRole("button", { name: feedCopy.reply })).toHaveCount(0);
});

test("repost with a comment; the original becomes unavailable when removed", async ({ page }) => {
  const [author, user] = await Promise.all([mainUser("orig"), mainUser("rep")]);
  const text = `original ${author.id.slice(0, 6)}`;
  await seedPosts(author.id, [text], Date.now());
  await signIn(page, user);
  await page.goto(`/u/${author.handle}`);
  await card(page, text).getByRole("button", { name: feedCopy.repost }).click();
  const dialog = page.getByRole("dialog", { name: feedCopy.repostTitle });
  await dialog.getByRole("textbox", { name: feedCopy.repostPlaceholder }).fill("миний бодол");
  await dialog.getByRole("button", { name: feedCopy.repost }).click();
  await page.goto("/feed");
  const repost = card(page, "миний бодол");
  await expect(repost).toContainText(text);

  await admin().from("posts").update({ status: "removed" }).eq("body", text).eq("author_id", author.id);
  await page.reload();
  await expect(card(page, "миний бодол")).toContainText(feedCopy.unavailable);
});

test("an unverified user sees a locked composer with the reason", async ({ page }) => {
  const user = await mainUser("unv", false);
  await signIn(page, user);
  await expect(page.getByRole("button", { name: feedCopy.publish, exact: true })).toBeDisabled();
  await expect(page.getByText(feedCopy.verifyToPost)).toBeVisible();
  await expect(page.getByRole("link", { name: verificationCopy.lockedActionLink }).first()).toHaveAttribute("href", "/verify");
});
