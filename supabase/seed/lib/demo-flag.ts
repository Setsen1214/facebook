import type { SeedDb } from "./client.ts";

// Launch fix M5: demo rows are visible only while the `demo_content` flag is on
// (migration fix3_demo_content_flag). seed:demo turns it on, seed:demo:clear turns it off.
// Never touches `teen_space`.
export async function setDemoFlag(db: SeedDb, enabled: boolean): Promise<void> {
  const { error } = await db.from("feature_flags").update({ enabled, updated_at: new Date().toISOString() }).eq("name", "demo_content");
  if (error) throw new Error(`demo_content flag: ${error.message}`);
}
