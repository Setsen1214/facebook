import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const env = { SITE_URL: "http://localhost:3100", MAIL_FROM: "app@test.mn", RESEND_API_KEY: undefined as string | undefined };
vi.mock("@/config/env", () => ({ getEnv: () => env }));
const logs: string[] = [];
vi.mock("@/lib/logger", () => ({ logger: { error: (m: string, f?: unknown) => logs.push(m + JSON.stringify(f ?? {})), warn: () => {}, info: () => {} } }));
const { sendMail, outboxAllowed, OUTBOX_DIR } = await import("@/server/services/mailer.service");

const mail = { to: "parent@example.mn", subject: "Холбоос", text: "secret-token-xyz" };
let dir: string;
let cwd: ReturnType<typeof vi.spyOn>;

// T-M5-15 (AC-M5-05): Resend HTTP when keyed, file outbox on localhost otherwise.
describe("mailer.service", () => {
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "mailer-"));
    cwd = vi.spyOn(process, "cwd").mockReturnValue(dir);
    env.RESEND_API_KEY = undefined;
    env.SITE_URL = "http://localhost:3100";
    logs.length = 0;
  });
  afterEach(() => {
    cwd.mockRestore();
    vi.unstubAllGlobals();
    rmSync(dir, { recursive: true, force: true });
  });

  it("writes the mail to the outbox without a key on localhost", async () => {
    expect(await sendMail(mail)).toEqual({ ok: true, transport: "outbox" });
    const files = readdirSync(path.join(dir, OUTBOX_DIR));
    expect(files).toHaveLength(1);
    expect(JSON.parse(readFileSync(path.join(dir, OUTBOX_DIR, files[0]!), "utf8"))).toMatchObject({ ...mail, from: "app@test.mn" });
  });

  it("refuses the outbox off localhost and logs no address or body", async () => {
    env.SITE_URL = "https://bodit.mn";
    expect(outboxAllowed(env.SITE_URL)).toBe(false);
    expect(await sendMail(mail)).toEqual({ ok: false });
    expect(logs.join(" ")).not.toMatch(/parent@|secret-token/);
  });

  it("posts to Resend with the key", async () => {
    env.RESEND_API_KEY = "re_test";
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendMail(mail)).toEqual({ ok: true, transport: "resend" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    expect(JSON.parse(String(init.body))).toMatchObject({ to: ["parent@example.mn"], subject: "Холбоос" });
  });

  it("returns ok false when Resend refuses or throws", async () => {
    env.RESEND_API_KEY = "re_test";
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 422 })));
    expect(await sendMail(mail)).toEqual({ ok: false });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect(await sendMail(mail)).toEqual({ ok: false });
    expect(logs.join(" ")).not.toMatch(/parent@|secret-token/);
  });
});
