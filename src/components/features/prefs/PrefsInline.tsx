import { getPrefs } from "@/server/prefs";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeSwitch } from "./ThemeSwitch";

/** Compact theme (icons) and language switches for the signed-out top bar. */
export async function PrefsInline() {
  const prefs = await getPrefs();
  return (
    <div className="flex items-center gap-2">
      <div className="w-32 max-sm:hidden">
        <ThemeSwitch initial={prefs.theme} iconOnly />
      </div>
      <div className="w-44">
        <LanguageSwitch initial={prefs.locale} />
      </div>
    </div>
  );
}
