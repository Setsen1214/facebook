"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { prefsCopy } from "@/lib/i18n/copy/prefs";
import { applyTheme } from "@/lib/preferences-client";
import type { Theme } from "@/lib/theme";

const ICON = { system: "monitor", light: "sun", dark: "moon" } as const;

/** System / light / dark. Applies at once, without a reload. */
export function ThemeSwitch({ initial, iconOnly = false }: { initial: Theme; iconOnly?: boolean }) {
  const [theme, setTheme] = useState<Theme>(initial);
  const options = (["system", "light", "dark"] as const).map((v) => ({
    value: v,
    label: prefsCopy.themes[v],
    icon: <Icon name={ICON[v]} size={16} />,
  }));
  return (
    <Segmented
      label={prefsCopy.theme}
      value={theme}
      options={options}
      iconOnly={iconOnly}
      onChange={(v) => {
        setTheme(v);
        applyTheme(v);
      }}
    />
  );
}
