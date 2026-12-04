import "server-only";
import { getEnv } from "@/config/env";
import { qrPng } from "@/lib/qr-png";
import { selectSourceSlug } from "@/server/db/queries/growth";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { ApiResult } from "@/types/api";

// QR code of a source (AC-M1-27): a 512 px PNG of `${SITE_URL}/?ref=<slug>`. Admin only;
// the slug is read with the admin's own client (RLS).

export const QR_SIZE_PX = 512;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const sourceUrl = (slug: string) => `${getEnv().SITE_URL.replace(/\/+$/, "")}/?ref=${slug}`;

export async function sourceQrPng(id: string): Promise<ApiResult<{ slug: string; png: Buffer }>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  if (!UUID.test(id)) return fail("NOT_FOUND");
  const slug = await selectSourceSlug(await getServerClient(), id);
  if (!slug) return fail("NOT_FOUND");
  return ok({ slug, png: await qrPng(sourceUrl(slug), QR_SIZE_PX) });
}
