import { LOCALE, TIMEZONE } from "@/lib/constants";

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

/** Short relative time in Mongolian: "саяхан", "5 минутын өмнө", "2 цагийн өмнө", "3 өдрийн өмнө". */
export function formatRelative(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const sec = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (sec < 60) return "саяхан";
  if (sec < 3600) return `${Math.floor(sec / 60)} минутын өмнө`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} цагийн өмнө`;
  if (sec < 7 * 86400) return `${Math.floor(sec / 86400)} өдрийн өмнө`;
  return formatDate(d);
}
