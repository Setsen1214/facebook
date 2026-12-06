import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/config/env";
import { logger } from "@/lib/logger";

// Transactional mail (spec Q11: Resend HTTP for the parent-link email, T-M5-15). With
// RESEND_API_KEY set, mail goes to the Resend HTTP API (plain fetch, no SDK). Without it,
// and only when SITE_URL is on localhost, each mail is written as JSON under `.outbox/`
// (git-ignored) so local runs and E2E can read it. Never log the address or the body.

export type Mail = { to: string; subject: string; text: string };
export type MailResult = { ok: true; transport: "resend" | "outbox" } | { ok: false };

const RESEND_URL = "https://api.resend.com/emails";
export const OUTBOX_DIR = ".outbox";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function outboxAllowed(siteUrl: string): boolean {
  return LOCAL_HOSTS.has(new URL(siteUrl).hostname);
}

async function sendResend(mail: Mail, key: string, from: string): Promise<boolean> {
  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
  });
  if (!res.ok) logger.error("mailer: resend refused", { status: res.status });
  return res.ok;
}

async function writeOutbox(mail: Mail, from: string): Promise<void> {
  const dir = path.join(process.cwd(), OUTBOX_DIR);
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${randomUUID()}.json`);
  const record = { from, ...mail, createdAt: new Date().toISOString() };
  await writeFile(file, JSON.stringify(record, null, 2), { encoding: "utf8", mode: 0o600 });
}

/** Sends one mail. Failures return `{ ok: false }`; the caller decides what the user sees. */
export async function sendMail(mail: Mail): Promise<MailResult> {
  const env = getEnv();
  const from = env.MAIL_FROM ?? "no-reply@localhost";
  try {
    if (env.RESEND_API_KEY) {
      return (await sendResend(mail, env.RESEND_API_KEY, from)) ? { ok: true, transport: "resend" } : { ok: false };
    }
    if (!outboxAllowed(env.SITE_URL)) {
      logger.error("mailer: no transport configured");
      return { ok: false };
    }
    await writeOutbox(mail, from);
    return { ok: true, transport: "outbox" };
  } catch (error) {
    logger.error("mailer: send failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return { ok: false };
  }
}
