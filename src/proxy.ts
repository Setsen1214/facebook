import { NextRequest } from "next/server";
import { getEnv, isProduction } from "@/config/env";
import { buildCsp, makeNonce } from "@/lib/middleware/csp";
import { updateSession } from "@/lib/middleware/session";

// Next 16 proxy (formerly middleware). Runs on the Node.js runtime by default;
// no `runtime` export is allowed here. Sets a per-request CSP nonce (AC-M6-10: the request
// header lets Next nonce its own scripts; the root layout renders dynamically for it), then
// refreshes the Supabase session, applies space redirects, the teen space gate (flag
// teen_space, M5), the `?ref` attribution cookie and the admin gate (role, AAL2, 8 h).
export async function proxy(request: NextRequest) {
  const env = getEnv();
  const nonce = makeNonce();
  const csp = buildCsp(nonce, {
    dev: !isProduction,
    supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
    https: new URL(env.SITE_URL).protocol === "https:",
  });
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const response = await updateSession(new NextRequest(request, { headers }));
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_vercel|favicon.ico|sw\\.js|api/health|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
