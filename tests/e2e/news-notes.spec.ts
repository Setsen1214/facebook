import { expect, test } from "@playwright/test";
import { newsNotesCopy as m } from "@/lib/i18n/copy/news-notes";
import { admin } from "../rls/harness/admin";
import { clusterRaters, rateHelpful, seedArticle, seedOutlet } from "./helpers/news";
import { axeViolations, mainUser, secondBrowser, signIn } from "./helpers/social";

// T-M4-22 (AC-M4-06, AC-M4-07): a verified user adds a note; it is not shown to readers
// while it needs ratings (raters see it labelled); helpful ratings from one cluster are
// not enough; once both clusters agree the note shows to every reader. Nothing is deleted.
test("a context note shows only after both clusters rate it helpful", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const [owner, writer, reader] = await Promise.all([mainUser("nno"), mainUser("nnw"), mainUser("nnr", false)]);
  const raters = await Promise.all(["a", "b", "c", "d", "e", "f"].map((x) => mainUser(`nr${x}`)));
  const outlet = await seedOutlet(owner.id, `Тайлбарын сонин ${owner.id.slice(0, 6)}`);
  const article = await seedArticle(outlet.id, owner.id, `Тайлбартай мэдээ ${owner.id.slice(0, 6)}`);
  const body = `Энэ тоо 2023 оны тайлангаас авсан, 2024 онд өөрчлөгдсөн ${writer.id.slice(0, 6)}`;
  const uncluster = await clusterRaters([raters.slice(0, 3).map((r) => r.id), raters.slice(3).map((r) => r.id)]);
  try {
    await signIn(page, writer);
    await page.goto(`/news/a/${article}`);
    await expect(page.getByText(m.none)).toBeVisible();
    await page.getByLabel(m.body).fill(body);
    await page.getByRole("button", { name: m.submit }).click();
    await expect(page.getByText(m.yoursPending)).toBeVisible({ timeout: 15_000 });
    expect(await axeViolations(page)).toEqual([]);
    const note = (await admin().from("context_notes").select("id").eq("author_id", writer.id).single()).data!.id;

    const rater = await secondBrowser(browser, raters[0]!);
    await rater.page.goto(`/news/a/${article}`);
    const pending = rater.page.getByTestId("context-note").filter({ hasText: body });
    await expect(pending.getByText(m.needsMore)).toBeVisible();
    await pending.getByRole("button", { name: m.helpful, exact: true }).click();
    await expect(pending.getByRole("button", { name: m.helpful, exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await axeViolations(rater.page)).toEqual([]);
    await rater.close();

    await rateHelpful(note, raters.slice(1, 3).map((r) => r.id));
    const readerView = await secondBrowser(browser, reader);
    await readerView.page.goto(`/news/a/${article}`);
    await expect(readerView.page.getByText(body)).toHaveCount(0);
    await expect(readerView.page.getByText(m.lockedBody)).toBeVisible();

    await rateHelpful(note, raters.slice(3).map((r) => r.id));
    await readerView.page.reload();
    await expect(readerView.page.getByTestId("context-note").filter({ hasText: body })).toBeVisible();
    await expect(readerView.page.getByText(m.needsMore)).toHaveCount(0);
    expect(await axeViolations(readerView.page)).toEqual([]);
    await readerView.close();
  } finally {
    await uncluster();
  }
});
