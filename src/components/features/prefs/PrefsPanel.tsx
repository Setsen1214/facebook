import { prefsCopy } from "@/lib/i18n/copy/prefs";
import { getPrefs } from "@/server/prefs";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeSwitch } from "./ThemeSwitch";

/** Theme and language controls with visible labels (settings page, right rail). */
export async function PrefsPanel() {
  const prefs = await getPrefs();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium text-fg-muted">{prefsCopy.theme}</p>
        <ThemeSwitch initial={prefs.theme} />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium text-fg-muted">{prefsCopy.language}</p>
        <LanguageSwitch initial={prefs.locale} />
      </div>
    </div>
  );
}
