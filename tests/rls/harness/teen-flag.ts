// M5 teen harness: the `teen_space` flag and the teen signup cap. RLS files run one at a
// time (fileParallelism: false), so a file may switch the flag on for its run and off after.
import { afterAll, beforeAll } from "vitest";
import { admin } from "./admin";

export async function setTeenFlag(on: boolean): Promise<void> {
  const { error } = await admin().from("feature_flags").update({ enabled: on }).eq("name", "teen_space");
  if (error) throw new Error(`set teen flag failed: ${error.message}`);
}

/** Flag on for the whole file, back off (the seeded default) afterwards. */
export function teenFlagForFile(): void {
  beforeAll(() => setTeenFlag(true));
  afterAll(() => setTeenFlag(false));
}

/** `count` = currently active teen-space accounts (teen_active_count), `cap` = the cap. */
export async function teenSignupState(): Promise<{ count: number; cap: number }> {
  const { data, error } = await admin().from("teen_signup_state").select("cap").single();
  if (error || !data) throw new Error(`teen signup state failed: ${error?.message}`);
  const n = await admin().rpc("teen_active_count");
  if (n.error) throw new Error(`teen active count failed: ${n.error.message}`);
  return { count: n.data as number, cap: data.cap };
}

/** Keeps room under the cap for `n` more teen signups (test runs keep adding teens). */
export async function ensureTeenRoom(n = 1): Promise<void> {
  const s = await teenSignupState();
  if (s.count + n <= s.cap) return;
  const { error } = await admin().rpc("set_teen_signup_cap", { p_cap: s.count + n + 50 });
  if (error) throw new Error(`raise teen cap failed: ${error.message}`);
}

/** Runs `fn` with the flag on and room under the cap, restoring the previous flag value. */
export async function withTeenSignup<T>(fn: () => Promise<T>): Promise<T> {
  const before = (await admin().from("feature_flags").select("enabled").eq("name", "teen_space").single()).data?.enabled ?? false;
  await setTeenFlag(true);
  await ensureTeenRoom();
  try {
    return await fn();
  } finally {
    await setTeenFlag(before);
  }
}
