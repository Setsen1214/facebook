import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { getServerClient } from "@/server/db/server-client";

// Email link landing (signup confirm, recovery, email change). Exchanges the PKCE code
// or verifies the token hash, then sends the user to a same-site `next` path.

const OTP_TYPES = new Set<EmailOtpType>(["signup", "recovery", "email_change", "email", "invite", "magiclink"]);

/** Only same-site absolute paths; anything else falls back to /login. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/login";
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const db = await getServerClient();

  let error: { code?: string; status?: number } | null = null;
  if (code) {
    ({ error } = await db.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type && OTP_TYPES.has(type)) {
    ({ error } = await db.auth.verifyOtp({ token_hash: tokenHash, type }));
  } else {
    error = { code: "missing_params" };
  }

  if (error) {
    logger.warn("auth.callback: link not accepted", { code: error.code ?? "unknown", status: error.status });
    // A signup link still confirms the email at the auth server; the user can log in.
    const target = new URL("/login", request.url);
    target.searchParams.set("link", "invalid");
    return NextResponse.redirect(target);
  }
  return NextResponse.redirect(new URL(next, request.url));
}
