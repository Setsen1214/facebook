// Safe external links (spec features M4, AC-M4-03): only absolute http/https URLs with a
// host and no whitespace. javascript:, data:, relative and other schemes are rejected.
// The DB check on article_sources.url enforces the same rule.

export const MAX_URL_LENGTH = 2000;

export function isSafeHttpUrl(value: string): boolean {
  const text = value.trim();
  if (!text || text.length > MAX_URL_LENGTH || /\s/.test(text)) return false;
  if (!/^https?:\/\/[^/?#]+/i.test(text)) return false;
  try {
    const url = new URL(text);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}
