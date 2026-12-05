// URL slugs for outlets (spec features M4 /news/o/[slug]): Mongolian Cyrillic is
// transliterated to Latin, everything else becomes "-", plus a short random suffix so two
// outlets with the same name never collide. Pure apart from the injected suffix.

const MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh",
  щ: "sh", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function slugBase(name: string): string {
  const latin = [...name.toLowerCase()].map((c) => MAP[c] ?? c).join("");
  return latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "") || "outlet";
}

/** `<base>-<suffix>`; the suffix is 6 lowercase hex characters. */
export function outletSlug(name: string, suffix: string): string {
  return `${slugBase(name)}-${suffix.toLowerCase().replace(/[^a-f0-9]/g, "").slice(0, 6).padEnd(6, "0")}`;
}
