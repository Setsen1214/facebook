"use client";

import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { parentCopy as m } from "@/lib/i18n/copy/teen-parent";
import { updateTeenSettings } from "@/server/actions/teen.actions";
import type { TeenSettings } from "@/types/teen";

// Teen privacy settings (AC-M5-14). The parent may turn each one on or off; the teen may
// only turn them off (`tightenOnly` disables switching on; the DB enforces it too).
const keys = () => [["friendRequestsAllowed", m.friendRequests], ["groupJoinAllowed", m.groupJoin], ["dmAllowed", m.dm]] as const;

export function PrivacyToggles({ teenId, initial, tightenOnly = false }: { teenId: string; initial: TeenSettings; tightenOnly?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial);
  const [msg, setMsg] = useState<{ text: string; tone: "error" | "success" } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await updateTeenSettings({ teenId, ...value });
    if (!res.ok) return setMsg({ text: res.error.fields?.form ?? res.error.message, tone: "error" });
    setSaved(res.data);
    setValue(res.data);
    setMsg({ text: m.saved, tone: "success" });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      {keys().map(([key, label]) => (
        <label key={key} className="flex min-h-11 items-center gap-2 text-fg">
          <input type="checkbox" className="size-5 accent-teen" checked={value[key]} disabled={tightenOnly && !saved[key]}
            onChange={(e) => setValue({ ...value, [key]: e.target.checked })} />
          {label}
        </label>
      ))}
      <FormAlert message={msg?.text} tone={msg?.tone} />
      <Button type="submit" size="sm" variant="secondary" className="self-start">{m.save}</Button>
    </form>
  );
}
