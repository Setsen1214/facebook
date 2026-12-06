// Demo seed fixtures (M6): env for the seed scripts from the local stack, and a guard so a
// test that seeds also clears afterwards, unless demo data was already there before it ran.
import { runSeed } from "../../../supabase/seed/demo";
import { runClear } from "../../../supabase/seed/demo-clear";
import { countDemo, totalDemo } from "../../../supabase/seed/lib/counts";
import { seedDb } from "../../../supabase/seed/lib/client";
import { stack } from "./admin";

export const seedEnv = () => ({ NEXT_PUBLIC_SUPABASE_URL: stack().url, SUPABASE_SERVICE_ROLE_KEY: stack().serviceKey });
export const demoDb = () => seedDb(seedEnv());
export const demoTotal = async () => totalDemo(await countDemo(demoDb()));
const quiet = () => undefined;

export async function seedDemo(log: (l: string) => void = quiet): Promise<number> {
  return runSeed(seedEnv(), [], log);
}

export async function clearDemo(log: (l: string) => void = quiet): Promise<number> {
  return runClear(seedEnv(), [], log);
}
