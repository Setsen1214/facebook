"use server";

import { hasPromotionNotice } from "@/server/services/promotion.service";

// Read adapter for the /feed promotion banner (AC-M5-18): true while the notice is unread.
export async function promotionNotice(): Promise<boolean> {
  return hasPromotionNotice().catch(() => false);
}
