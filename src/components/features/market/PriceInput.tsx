"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { formatMnt } from "@/lib/money";

// Whole-tugrik price field (AC-M3-02). The user may type "12 500" or "12,500"; the
// server parses it. A live preview shows the amount as it will be displayed ("12,500₮").
type Props = { name: string; defaultValue?: string; error?: string };

function preview(raw: string): string | null {
  const cleaned = raw.replace(/[\s,₮]/g, "");
  return /^\d{1,11}$/.test(cleaned) ? formatMnt(Number(cleaned)) : null;
}

export function PriceInput({ name, defaultValue = "", error }: Props) {
  const [value, setValue] = useState(defaultValue);
  const shown = preview(value);
  return (
    <Input
      label={m.fields.price}
      name={name}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      inputMode="numeric"
      autoComplete="off"
      hint={shown ? t(m.pricePreview, { price: shown }) : undefined}
      error={error}
      required
    />
  );
}
