// Content-Security-Policy for HTML responses (spec 6.3 Headers, AC-M6-10). Scripts need the
// per-request nonce ('strict-dynamic' lets Next's nonced loader pull its chunks); no inline
// script runs without it. Styles allow inline attributes (React style props), never scripts.
// connect-src and img-src name the Supabase project (REST, Realtime websocket, Storage).

export type CspOptions = { dev: boolean; supabaseUrl: string; https: boolean };

/** Fresh, unguessable nonce for one request (base64 of 16 random bytes). */
export function makeNonce(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
}

export function buildCsp(nonce: string, o: CspOptions): string {
  const supabase = new URL(o.supabaseUrl);
  const ws = `${supabase.protocol === "https:" ? "wss" : "ws"}://${supabase.host}`;
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${o.dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${supabase.origin}`,
    "font-src 'self'",
    `connect-src 'self' ${supabase.origin} ${ws}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (o.https) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}
