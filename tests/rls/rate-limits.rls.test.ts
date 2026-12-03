import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { admin, sql } from "./harness/admin";
import { as } from "./harness/as";
import { ensureUser, type Actor } from "./harness/users";

type Decision = { allowed: boolean; remaining: number; retry_after_sec: number };

const scope = () => `rls_${randomUUID().slice(0, 8)}`;

/** Waits until the current fixed window has at least `marginMs` left. */
async function freshWindow(windowSec: number, marginMs: number): Promise<void> {
  const left = windowSec * 1000 - (Date.now() % (windowSec * 1000));
  if (left < marginMs) await new Promise((r) => setTimeout(r, left + 50));
}

async function hit(actor: Actor, s: string, subject: string, windowSec: number, max: number) {
  const db = await as(actor);
  const { data, error } = await db.rpc("check_rate_limit", { scope: s, subject, window_sec: windowSec, max });
  return { data: data as Decision | null, error };
}

describe("check_rate_limit (AC-M0-07)", () => {
  it("allows max calls, then denies with retry_after_sec > 0", async () => {
    await freshWindow(3600, 30_000);
    const s = scope();
    for (let i = 0; i < 3; i++) {
      const { data, error } = await hit("user_main", s, "x", 3600, 3);
      expect(error).toBeNull();
      expect(data).toMatchObject({ allowed: true, remaining: 2 - i, retry_after_sec: 0 });
    }
    const { data } = await hit("user_main", s, "x", 3600, 3);
    expect(data?.allowed).toBe(false);
    expect(data?.retry_after_sec).toBeGreaterThan(0);
  });

  it("resets in a new window", async () => {
    await freshWindow(2, 1_500);
    const s = scope();
    expect((await hit("user_main", s, "x", 2, 1)).data?.allowed).toBe(true);
    expect((await hit("user_main", s, "x", 2, 1)).data?.allowed).toBe(false);
    await new Promise((r) => setTimeout(r, 2_100));
    expect((await hit("user_main", s, "x", 2, 1)).data?.allowed).toBe(true);
  });

  it("ignores a forged subject for authenticated callers", async () => {
    const s = scope();
    const victim = await ensureUser("parent");
    const me = await ensureUser("user_main");
    await hit("user_main", s, victim.id, 3600, 5);
    const rows = await sql<{ key: string }>(`select key from public.rate_limits where key like '${s}:%'`);
    expect(rows.map((r) => r.key)).toEqual([`${s}:${me.id}`]);
  });

  it("lets the service role count a hashed anonymous subject", async () => {
    const s = scope();
    const { data, error } = await admin().rpc("check_rate_limit", { scope: s, subject: "iphash", window_sec: 60, max: 1 });
    expect(error).toBeNull();
    expect((data as Decision).allowed).toBe(true);
  });

  it("denies execute to anon", async () => {
    const { error } = await hit("anon", scope(), "x", 60, 1);
    expect(error).not.toBeNull();
  });
});

describe("rate_limits table (AC-M0-07)", () => {
  for (const actor of ["user_main", "admin", "anon"] as const) {
    it(`is not selectable or writable by ${actor}`, async () => {
      const db = await as(actor);
      const read = await db.from("rate_limits").select("key");
      expect(read.error?.code).toBe("42501");
      const row = { key: `${scope()}:x`, window_start: new Date().toISOString(), expires_at: new Date().toISOString() };
      const write = await db.from("rate_limits").insert(row);
      expect(write.error?.code).toBe("42501");
    });
  }
});
