// Locale-aware copy objects. Each object in src/lib/i18n/copy/* wraps its Mongolian and English
// dictionaries in a Proxy that picks the active locale on every property read, so call sites
// keep plain `fooCopy.bar` access. Resolve strings at render time, not at module level.
//
// Active locale: in the browser, <html lang> (set by the root layout from the locale cookie);
// on the server, the resolver installed by src/instrumentation.ts (request cookie), else "mn".

export const LOCALES = ["mn", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "mn";
export const LOCALE_COOKIE = "locale";

/** The English dictionary must match the Mongolian shape; literal types widen to string. */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer E)[]
      ? readonly Widen<E>[]
      : T extends object
        ? { readonly [K in keyof T]: Widen<T[K]> }
        : T;

type Resolver = () => Locale | undefined;
const KEY = Symbol.for("app.localeResolver");

/** Installed once per server process (instrumentation). */
export function setServerLocaleResolver(fn: Resolver): void {
  (globalThis as Record<symbol, unknown>)[KEY] = fn;
}

export function isLocale(v: unknown): v is Locale {
  return v === "mn" || v === "en";
}

export function currentLocale(): Locale {
  if (typeof document !== "undefined") return document.documentElement.lang === "en" ? "en" : "mn";
  const fn = (globalThis as Record<symbol, unknown>)[KEY] as Resolver | undefined;
  try {
    return fn?.() ?? DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

type Dicts = Record<Locale, unknown>;

function at(root: unknown, path: readonly PropertyKey[]): unknown {
  let v = root;
  for (const k of path) v = v == null ? undefined : (v as Record<PropertyKey, unknown>)[k];
  return v;
}

function isPlainObject(v: unknown): v is object {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function wrap(dicts: Dicts, path: readonly PropertyKey[], cache: Map<string, object>): object {
  const id = path.map(String).join("\u0000");
  const hit = cache.get(id);
  if (hit) return hit;
  const resolve = () => (at(dicts[currentLocale()], path) ?? at(dicts.mn, path)) as object;
  const proxy = new Proxy({}, {
    get(_t, key) {
      const v = Reflect.get(resolve(), key);
      return isPlainObject(v) ? wrap(dicts, [...path, key], cache) : v;
    },
    has: (_t, key) => Reflect.has(resolve(), key),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor(_t, key) {
      const d = Reflect.getOwnPropertyDescriptor(resolve(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
    set: () => false,
  });
  cache.set(id, proxy);
  return proxy;
}

/** One copy object in both languages. */
export function localize<T extends object>(mn: T, en: Widen<T>): T {
  return wrap({ mn, en }, [], new Map()) as T;
}
