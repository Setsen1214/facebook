// CSRF check for mutating route handlers (spec 6.3): the Origin header must equal SITE_URL.
// Missing, malformed or different origins are refused.
export function isAllowedOrigin(origin: string | null | undefined, siteUrl: string): boolean {
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
}
