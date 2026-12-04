import { HASHTAG_MAX, hashtagHref } from "./hashtags";

// Splits user text into plain text, hashtag and link segments (AC-M2-09, AC-M2-28).
// Components render every segment as React text (never HTML). Links are allowlisted:
// http and https only, no credentials; they get LINK_REL and open in a new tab.

export const LINK_REL = "nofollow noopener noreferrer ugc";

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "tag"; text: string; href: string }
  | { kind: "link"; text: string; href: string; rel: typeof LINK_REL };

const TOKEN = /(https?:\/\/[^\s<>"'`]+)|#([\p{L}\p{N}_]+)/giu;
const TRAILING = /[.,!?;:)\]}»"']+$/u;

/** A safe absolute http(s) URL string, or null. */
export function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function push(out: Segment[], text: string): void {
  if (!text) return;
  const last = out[out.length - 1];
  if (last?.kind === "text") last.text += text;
  else out.push({ kind: "text", text });
}

export function linkify(body: string): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of body.matchAll(TOKEN)) {
    const start = m.index ?? 0;
    push(out, body.slice(at, start));
    let token = m[0];
    if (m[1]) {
      const tail = token.match(TRAILING)?.[0] ?? "";
      token = token.slice(0, token.length - tail.length);
      const href = safeHref(token);
      if (href) out.push({ kind: "link", text: token, href, rel: LINK_REL });
      else push(out, token);
      push(out, tail);
    } else {
      const tag = (m[2] ?? "").toLowerCase();
      if (tag.length <= HASHTAG_MAX) out.push({ kind: "tag", text: token, href: hashtagHref(tag) });
      else push(out, token);
    }
    at = start + m[0].length;
  }
  push(out, body.slice(at));
  return out;
}
