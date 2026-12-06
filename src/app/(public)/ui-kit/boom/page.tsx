import { notFound } from "next/navigation";
import { connection } from "next/server";
import { devPagesEnabled } from "@/config/env";

// Dev/E2E-only (same gate as /ui-kit): throws a server error so tests/e2e/system-states
// can check the Mongolian 500 page without a stack (AC-M6-04). 404 in production.
export default async function BoomPage() {
  await connection();
  if (!devPagesEnabled()) notFound();
  throw new Error("ui-kit boom: secret-internal-detail");
}
