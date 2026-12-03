// Structured logger. Redacts personal data before anything is written (AC-M0-09).

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogSink = (level: LogLevel, line: string) => void;

const REDACTED = "[REDACTED]";
const SENSITIVE = ["password", "token", "email", "birthdate", "phone", "image", "secret", "cookie"];
const MAX_DEPTH = 6;

/** True for keys that may carry personal data: password, token, email, ..., id, user_id, userId. */
export function isSensitiveKey(key: string): boolean {
  const k = key.toLowerCase();
  if (SENSITIVE.some((s) => k.includes(s))) return true;
  return k === "id" || k.endsWith("_id") || /[a-z]Id$/.test(key);
}

/** Deep copy with sensitive fields replaced. Errors keep only name and message. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return "[DEPTH]";
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, isSensitiveKey(k) ? REDACTED : redact(v, depth + 1)]),
    );
  }
  return value;
}

const defaultSink: LogSink = (level, line) => {
  // The only console use in src/: every other file logs through this module.
  // eslint-disable-next-line no-console
  (level === "error" || level === "warn" ? console.error : console.log)(line);
};

let sink: LogSink = defaultSink;

/** Test hook: capture output instead of writing to the console. */
export function setLogSink(next: LogSink | null): void {
  sink = next ?? defaultSink;
}

function write(level: LogLevel, msg: string, context?: Record<string, unknown>): void {
  const entry = { level, msg, time: new Date().toISOString(), ...(redact(context ?? {}) as object) };
  sink(level, JSON.stringify(entry));
}

export const logger = {
  debug: (msg: string, ctx?: Record<string, unknown>) => write("debug", msg, ctx),
  info: (msg: string, ctx?: Record<string, unknown>) => write("info", msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => write("warn", msg, ctx),
  error: (msg: string, ctx?: Record<string, unknown>) => write("error", msg, ctx),
};
