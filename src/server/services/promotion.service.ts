import "server-only";
import { viewer } from "@/server/services/viewer.service";

// Promotion notice (AC-M5-18): a teen who turned 16 lands in Main unverified; until the
// promotion notification is read, /feed shows a banner asking to verify. Own rows only (RLS).

export async function hasPromotionNotice(): Promise<boolean> {
  const who = await viewer();
  if (!who.ok) return false;
  const { data, error } = await who.data.db.from("notifications").select("id")
    .eq("user_id", who.data.uid).eq("type", "system").eq("target_type", "promotion").is("read_at", null).limit(1);
  return !error && (data ?? []).length > 0;
}
