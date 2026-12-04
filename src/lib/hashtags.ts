// Hashtags (AC-M2-09). Same rule as the DB trigger posts_extract_hashtags: '#' followed by
// unicode letters, digits or underscore; tags longer than 30 chars are ignored; lowercase.

export const HASHTAG_MAX = 30;
export const HASHTAG_PATTERN = /#([\p{L}\p{N}_]+)/gu;

/** Distinct lowercase tags in order of first appearance. */
export function extractHashtags(body: string): string[] {
  const out: string[] = [];
  for (const m of body.matchAll(HASHTAG_PATTERN)) {
    const tag = (m[1] ?? "").toLowerCase();
    if (tag.length <= HASHTAG_MAX && !out.includes(tag)) out.push(tag);
  }
  return out;
}

/** Search link for a tag: /search?q=%23tag&type=posts. */
export function hashtagHref(tag: string): string {
  return `/search?q=${encodeURIComponent(`#${tag}`)}&type=posts`;
}
