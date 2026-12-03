// App-wide constants. Product name lives in src/config/site.ts.

/** All "today" and age math uses the Mongolian calendar day. */
export const TIMEZONE = "Asia/Ulaanbaatar";
export const LOCALE = "mn-MN";

export const MIN_AGE = 13;
export const ADULT_AGE = 16;

export const PAGE_SIZE_DEFAULT = 15;
export const PAGE_SIZE_MIN = 10;
export const PAGE_SIZE_MAX = 20;

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const SECOND = 1;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
