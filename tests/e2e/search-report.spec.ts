import { expect, test } from "@playwright/test";
import { feedCopy } from "@/lib/i18n/copy/feed";
import { businessCopy } from "@/lib/i18n/copy/profile";
import { reportsCopy } from "@/lib/i18n/copy/reports";
import { searchCopy } from "@/lib/i18n/copy/search";
import { admin } from "../rls/harness/admin";
import { axeViolations, mainUser, seedPosts, signIn } from "./helpers/social";

// AC-M2-13, AC-M2-05, AC-M2-18, AC-M2-19: people search with a one-letter typo, post kind
// filter and hashtag, business create + directory filters, report from the post menu.

const letters = (n: number) => Array.from({ length: n }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("");

test("search finds people with a typo, posts by kind and hashtag", async ({ page }) => {
  const [user, target] = await Promise.all([mainUser("srch"), mainUser("srcht")]);
  const word = letters(14);
  await admin().from("profiles").update({ display_name: `Ноён ${word}` }).eq("id", target.id);
  const typo = `${word.slice(0, 13)}${word[13] === "x" ? "y" : "x"}`;
  const tag = `т${letters(6)}`;
  await seedPosts(target.id, [`нийлүүлнэ #${tag}`], Date.now());
  await admin().from("posts").update({ kind: "supplier" }).eq("author_id", target.id);
  await signIn(page, user);

  await page.goto(`/search?q=${typo}&type=people`);
  await expect(page.getByTestId("person-result").filter({ hasText: word })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  await page.goto("/search?q=a&type=people");
  await expect(page.getByText(searchCopy.minChars)).toBeVisible();

  await page.goto(`/search?q=${encodeURIComponent(`#${tag}`)}&type=posts&kind=supplier`);
  const post = page.getByTestId("post-card").filter({ hasText: tag });
  await expect(post).toBeVisible();
  await expect(post.getByTestId("post-kind")).toContainText(feedCopy.kinds.supplier);
  await page.goto(`/search?q=${encodeURIComponent(`#${tag}`)}&type=posts&kind=employee`);
  await expect(page.getByText(searchCopy.noResults)).toBeVisible();
});

test("a business is created and found through directory filters", async ({ page }) => {
  const user = await mainUser("biz");
  const city = `Хот${letters(5)}`;
  const name = `Дэлгүүр ${letters(5)}`;
  await signIn(page, user);
  await page.goto("/b/new");
  await page.getByRole("textbox", { name: businessCopy.name }).fill(name);
  const category = page.getByLabel(businessCopy.category);
  await category.selectOption({ index: 1 });
  const categoryId = await category.inputValue();
  await page.getByRole("textbox", { name: businessCopy.city }).fill(city);
  await page.getByRole("button", { name: businessCopy.create }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();

  await page.goto(`/directory?category=${categoryId}&city=${encodeURIComponent(city)}`);
  await expect(page.getByTestId("business-card").filter({ hasText: name })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  await page.goto(`/directory?category=${categoryId}&city=${encodeURIComponent(`${city}x`)}`);
  await expect(page.getByText(businessCopy.empty)).toBeVisible();
});

test("a post is reported from its menu with a required reason", async ({ page }) => {
  const [user, author] = await Promise.all([mainUser("rep"), mainUser("repa")]);
  const text = `report-me ${author.id.slice(0, 6)}`;
  await seedPosts(author.id, [text], Date.now());
  await signIn(page, user);
  await page.goto(`/u/${author.handle}`);
  const post = page.getByTestId("post-card").filter({ hasText: text });
  await post.getByRole("button", { name: feedCopy.moreMenu }).click();
  await page.getByRole("menuitem", { name: feedCopy.report }).click();
  const dialog = page.getByRole("dialog", { name: reportsCopy.title });
  await dialog.getByRole("button", { name: reportsCopy.submit }).click();
  await expect(dialog.getByRole("alert")).toHaveText(reportsCopy.reasonRequired);
  await dialog.getByLabel(reportsCopy.reasons.spam).check();
  await dialog.getByRole("button", { name: reportsCopy.submit }).click();
  await expect(dialog.getByText(reportsCopy.sent)).toBeVisible();
  const { data } = await admin().from("reports").select("target_type, reason, status").eq("reporter_id", user.id);
  expect(data).toEqual([{ target_type: "post", reason: "spam", status: "open" }]);
});
