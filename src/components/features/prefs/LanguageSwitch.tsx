"use client";

import { Segmented } from "@/components/ui/Segmented";
import { prefsCopy } from "@/lib/i18n/copy/prefs";
import type { Locale } from "@/lib/i18n/localize";
import { applyLocale } from "@/lib/preferences-client";

/** Монгол / English. Copy is resolved during render, so switching reloads the page. */
export function LanguageSwitch({ initial }: { initial: Locale }) {
  const options = (["mn", "en"] as const).map((v) => ({ value: v, label: prefsCopy.languages[v] }));
  return (
    <Segmented
      label={prefsCopy.language}
      value={initial}
      options={options}
      onChange={(v) => {
        if (v !== initial) applyLocale(v);
      }}
    />
  );
}
