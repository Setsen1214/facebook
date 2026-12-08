import { expect, test, type Page } from "@playwright/test";
import { t } from "@/lib/i18n/format";
import { listsCopy } from "@/lib/i18n/copy/lists";
import { newsCopy as m } from "@/lib/i18n/copy/news";
import { seedArticle, seedOutlet } from "./helpers/news";
import { axeViolations, mainUser, signIn } from "./helpers/social";

// T-M4-22 (AC-M4-05, AC-M6-13): /news shows only followed outlets, newest first by publish
// date; an unfollowed outlet appears only under "all outlets"; infinite scroll to the end.
async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
}

test("followed scope, chronological order and infinite scroll", async ({ page }) => {
  test.setTimeout(90_000);
  const [owner, reader] = await Promise.all([mainUser("nfo"), mainUser("nfr")]);
  const tag = owner.id.slice(0, 6);
  const followed = await seedOutlet(owner.id, `Дагах сонин ${tag}`);
  const other = await seedOutlet(owner.id, `Өөр сонин ${tag}`);
  const base = Date.now() - 60 * 60_000;
  for (let i = 0; i < 17; i++) await seedArticle(followed.id, owner.id, `Мэдээ ${tag} №${i}`, new Date(base + i * 60_000).toISOString());
  await seedArticle(other.id, owner.id, `Дагаагүй ${tag}`, new Date().toISOString());

  await signIn(page, reader);
  await page.goto("/news");
  await expect(page.getByText(m.feedEmpty)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole("link", { name: m.browseOutlets }).click();
  await expect(page.getByRole("heading", { name: m.outlets })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  const follow = page.getByRole("button", { name: t(m.followOutlet, { name: `Дагах сонин ${tag}` }) });
  await follow.click();
  await expect(page.getByRole("button", { name: t(m.unfollowOutlet, { name: `Дагах сонин ${tag}` }) })).toHaveAttribute("aria-pressed", "true");

  await page.goto("/news");
  const titles = page.locator("article h2");
  await expect(titles.first()).toHaveText(`Мэдээ ${tag} №16`);
  await expect(titles).toHaveCount(15);
  await expect(page.getByText(`Дагаагүй ${tag}`)).toHaveCount(0);
  await scrollToEnd(page);
  await expect(titles).toHaveCount(17, { timeout: 15_000 });
  await expect(titles.last()).toHaveText(`Мэдээ ${tag} №0`);
  await scrollToEnd(page);
  await expect(page.getByText(listsCopy.allCaughtUp)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);

  await page.getByRole("link", { name: m.scopes.all }).click();
  await expect(page.getByText(`Дагаагүй ${tag}`)).toBeVisible();

  await page.goto(`/news/o/${other.slug}`);
  await expect(page.getByRole("heading", { name: `Өөр сонин ${tag}` })).toBeVisible();
  await expect(page.getByText(`Дагаагүй ${tag}`)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
