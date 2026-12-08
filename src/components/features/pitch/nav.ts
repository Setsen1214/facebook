import type { CSSProperties } from "react";

// Pure navigation rules for the pitch deck (/pitch). No DOM, no React state.

export const SLIDE_SLUGS = [
  "title",
  "problem",
  "dramas",
  "champion",
  "solution",
  "audience",
  "business",
  "leaders",
  "laws-support",
  "laws-risk",
  "sources",
  "closing",
] as const;

export type SlideSlug = (typeof SLIDE_SLUGS)[number];

export function clampIndex(i: number, total: number): number {
  if (total <= 0 || Number.isNaN(i)) return 0;
  return Math.min(Math.max(Math.trunc(i), 0), total - 1);
}

/** "#problem" or "#2" (1-based) to an index; anything else is the first slide. */
export function indexFromHash(hash: string, slugs: readonly string[]): number {
  const key = decodeURIComponent(hash.replace(/^#/, "")).trim();
  if (!key) return 0;
  const bySlug = slugs.indexOf(key);
  if (bySlug >= 0) return bySlug;
  if (/^\d+$/.test(key)) return clampIndex(Number(key) - 1, slugs.length);
  return 0;
}

/** Target index for a key press, or null when the key is not a deck key. */
export function indexForKey(key: string, current: number, total: number): number | null {
  switch (key) {
    case "ArrowRight":
    case "PageDown":
    case " ":
      return clampIndex(current + 1, total);
    case "ArrowLeft":
    case "PageUp":
      return clampIndex(current - 1, total);
    case "Home":
      return 0;
    case "End":
      return clampIndex(total - 1, total);
    default:
      return null;
  }
}

/** -1 (back), 1 (forward) or 0 for a touch gesture; mostly-vertical moves are scrolls. */
export function swipeDirection(dx: number, dy: number, threshold = 50): -1 | 0 | 1 {
  if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

/** Click on the left third goes back, anywhere else goes forward. */
export function clickDirection(x: number, width: number): -1 | 1 {
  return width > 0 && x < width / 3 ? -1 : 1;
}

/** Inline custom property for staggered entrance animations. */
export function stagger(i: number): CSSProperties {
  return { "--i": i } as CSSProperties;
}
