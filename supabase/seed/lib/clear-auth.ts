// Auth part of the demo clear (AC-M6-20): deletes every auth user with an `@demo.invalid`
// email (consents and roles go with them). Returns the number deleted.
import { DEMO_DOMAIN, type SeedDb } from "./client.ts";

export async function demoAuthIds(db: SeedDb): Promise<string[]> {
  const ids: string[] = [];
  for (let page = 1; page < 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    ids.push(...data.users.filter((u) => u.email?.toLowerCase().endsWith(DEMO_DOMAIN)).map((u) => u.id));
    if (data.users.length < 1000) break;
  }
  return ids;
}

export async function clearDemoAuth(db: SeedDb, ids: string[]): Promise<number> {
  for (const id of ids) {
    const { error } = await db.auth.admin.deleteUser(id);
    if (error) throw new Error(`deleteUser: ${error.message}`);
  }
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await db.from("consents").delete().in("user_id", ids.slice(i, i + 100));
    if (error) throw new Error(`delete consents: ${error.message}`);
  }
  return ids.length;
}
