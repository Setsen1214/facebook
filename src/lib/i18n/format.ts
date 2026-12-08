import { LOCALE, TIMEZONE } from "@/lib/constants";
import { currentLocale } from "./localize";

/** Replaces {name} placeholders. Unknown placeholders stay as they are. */
export function t(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

/** 12345 -> "12,345" (Mongolian grouping). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

/** Calendar date in Asia/Ulaanbaatar, e.g. "2026.12.03". */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return parts.replace(/-/g, ".");
}

/** Date and 24 h time in Asia/Ulaanbaatar, e.g. "2026.12.03 14:05". */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return `${formatDate(d)} ${time}`;
}

const RELATIVE = {
  mn: { now: "саяхан", min: (n: number) => `${n} минутын өмнө`, hour: (n: number) => `${n} цагийн өмнө`, day: (n: number) => `${n} өдрийн өмнө` },
  en: { now: "just now", min: (n: number) => `${n}m ago`, hour: (n: number) => `${n}h ago`, day: (n: number) => `${n}d ago` },
} as const;

/** Short relative time in the active locale: "саяхан" / "just now", "5 минутын өмнө" / "5m ago", ... */
export function formatRelative(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const r = RELATIVE[currentLocale()];
  const sec = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (sec < 60) return r.now;
  if (sec < 3600) return r.min(Math.floor(sec / 60));
  if (sec < 86400) return r.hour(Math.floor(sec / 3600));
  if (sec < 7 * 86400) return r.day(Math.floor(sec / 86400));
  return formatDate(d);
}
