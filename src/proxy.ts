import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/middleware/session";

// Next 16 proxy (formerly middleware). Runs on the Node.js runtime by default;
// no `runtime` export is allowed here. Refreshes the Supabase session, applies space
// redirects, the teen space gate (flag teen_space, M5), the `?ref` attribution cookie and
// the admin gate (role, AAL2, 8 h inactivity).
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/health|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
