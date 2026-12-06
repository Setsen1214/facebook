// Mongolian text bank for the demo seed (AC-M6-19): invented people, generic city names,
// short bios, plus a deterministic random source so every run makes the same content.
// Content strings live here and in supabase/seed/data/*, never in src/lib/i18n.

/** mulberry32: small deterministic PRNG, returns floats in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
export const int = (r: () => number, min: number, max: number) => min + Math.floor(r() * (max - min + 1));

/** `n` distinct items of `list` (n <= list.length), order shuffled by `r`. */
export function sample<T>(r: () => number, list: readonly T[], n: number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, n);
}

// Invented demo people: common given names with an invented initial, no real persons.
export const ADULT_NAMES = [
  "Батбаяр Д.", "Сарангэрэл Т.", "Ганзориг Б.", "Оюунчимэг Л.", "Төмөрбаатар Н.", "Наранцэцэг Ж.",
  "Энхтайван С.", "Мөнхзул Г.", "Баттулга Ц.", "Уянга Э.", "Эрдэнэбат О.", "Хонгорзул П.",
  "Пүрэвсүрэн Х.", "Номин Р.", "Тэмүүлэн А.", "Сувд-Эрдэнэ М.", "Болдбаатар Ч.", "Ариунаа В.",
  "Ганбат Ш.", "Цэцэгмаа Ю.", "Алтангэрэл Д.", "Бүрэнжаргал Т.", "Очирбат Б.", "Солонго Л.",
  "Мягмарсүрэн Н.", "Анударь Ж.", "Жаргалсайхан С.", "Индра Г.", "Дашдорж Ц.", "Гэрэлмаа Э.",
] as const;

export const TEEN_NAMES = ["Тэмүүжин", "Ану", "Билгүүн", "Мишээл", "Хулан", "Тэнгис", "Марал", "Од"] as const;

export const CITIES = ["Улаанбаатар", "Дархан", "Эрдэнэт", "Чойбалсан", "Мөрөн", "Ховд", "Өлгий", "Сайншанд"] as const;

export const BIOS = [
  "Өдөр бүр шинэ зүйл сурахыг хичээдэг.", "Гэр бүл, ном, уулын аялал.", "Жижиг бизнес эрхэлдэг, хамтрагч хайж байна.",
  "Хотын ногоон байгууламжийн төлөө.", "Програм хангамж хөгжүүлэгч, кофе их уудаг.", "Багш. Хүүхдүүдэд математик заадаг.",
  "Морь унах, хөдөө явах дуртай.", "Гар урлал, эсгий бүтээл хийдэг.", "Тээвэр, логистикийн салбарт 10 жил.",
  "Сайн дурын ажилд оролцдог.",
] as const;

/** ISO timestamp `days` (fractional) before now. */
export const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** Birthdate (YYYY-MM-DD) for someone `years` old today, minus `extraDays`. */
export function birthdateForAge(years: number, extraDays = 30): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  d.setUTCDate(d.getUTCDate() - extraDays);
  return d.toISOString().slice(0, 10);
}
