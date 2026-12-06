// M5 E2E fixtures: the teen_space flag, teen users (13-15, made with the service role while
// the flag is on), approved parent links, friendships and the local mail outbox.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import { admin } from "../../rls/harness/admin";
import { ensureTeenRoom, setTeenFlag } from "../../rls/harness/teen-flag";
import { loginAs } from "./forms";
import { mainUser, type E2eUser } from "./social";
import { birthdateForAge, createUser, fakeIp } from "./users";

export { setTeenFlag };

/** Main-project specs only ever switch the flag on; teen-flag-off.spec.ts runs last and resets it. */
export const teenFlagOn = () => setTeenFlag(true);

export type E2eTeen = { id: string; email: string; handleCode: string };

export async function teenUser(tag: string, birthdate = birthdateForAge(14)): Promise<E2eTeen> {
  await teenFlagOn();
  await ensureTeenRoom();
  const user = await createUser(tag, { birthdate });
  const { data } = await admin().from("teen_profiles").select("handle_code").eq("user_id", user.id).single();
  return { ...user, handleCode: String(data?.handle_code) };
}

/** Approved link (service role); the teen may post from now on. */
export async function approve(teenId: string, parentId: string) {
  const now = new Date().toISOString();
  const { error } = await admin().from("parent_links").insert({ teen_id: teenId, parent_id: parentId, status: "approved", birthdate_attested: true, approved_at: now, decided_at: now });
  if (error) throw new Error(`approve link failed: ${error.message}`);
  await admin().from("teen_profiles").update({ approved_at: now }).eq("user_id", teenId);
}

export async function approvedTeen(tag: string): Promise<{ teen: E2eTeen; parent: E2eUser }> {
  const [teen, parent] = await Promise.all([teenUser(tag), mainUser(`${tag}p`)]);
  await approve(teen.id, parent.id);
  return { teen, parent };
}

export async function befriend(a: string, b: string) {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const { error } = await admin().from("teen_friendships").insert({ user_lo: lo, user_hi: hi, requested_by: a, status: "accepted" });
  if (error) throw new Error(`befriend failed: ${error.message}`);
}

/** Signs a teen in; the proxy lands teens on /teen. */
export async function signInTeen(page: Page, teen: { email: string }) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": fakeIp() });
  await loginAs(page, teen.email);
  await expect(page).toHaveURL(/\/teen$/);
}

/** The newest outbox mail to `to` (file transport, local only). Polls up to 10 s. */
export async function outboxLink(to: string): Promise<string> {
  const dir = path.join(process.cwd(), ".outbox");
  for (let i = 0; i < 20; i++) {
    const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).sort().reverse();
    for (const f of files) {
      const mail = JSON.parse(await readFile(path.join(dir, f), "utf8")) as { to: string; text: string };
      const link = mail.to === to ? /https?:\/\/\S+\/parent\/accept\?token=\S+/.exec(mail.text)?.[0] : undefined;
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("outbox mail not found");
}
