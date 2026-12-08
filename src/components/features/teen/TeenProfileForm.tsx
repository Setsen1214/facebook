"use client";

import { useState } from "react";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useTeenImages } from "@/hooks/useTeenImages";
import { teenCopy } from "@/lib/i18n/copy/teen";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { updateTeenProfile } from "@/server/actions/teen.actions";
import type { TeenProfile } from "@/types/teen";

// Teen profile edit (AC-M5-08): only display name, avatar and hobbies exist on a teen
// profile (no bio, city, birthdate or email). The avatar is a WebP in the private bucket.
export function TeenProfileForm({ profile }: { profile: TeenProfile }) {
  const [name, setName] = useState(profile.displayName);
  const [hobbies, setHobbies] = useState(profile.hobbies.join(", "));
  const [msg, setMsg] = useState<{ text: string; tone: "error" | "success" } | null>(null);
  const avatar = useTeenImages(1);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await updateTeenProfile({ displayName: name, hobbies, avatarPath: avatar.paths[0] });
    if (!res.ok) {
      const f = res.error.fields ?? {};
      return setMsg({ text: f.form ?? f.displayName ?? f.hobbies ?? res.error.message, tone: "error" });
    }
    setMsg({ text: teenCopy.saved, tone: "success" });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-label={m.profileTitle}>
      <Input label={m.displayName} value={name} onChange={(e) => setName(e.target.value)} required maxLength={50} />
      <Input label={m.hobbies} value={hobbies} onChange={(e) => setHobbies(e.target.value)} maxLength={450} />
      <label className="flex flex-col gap-1 text-sm font-medium text-fg">
        {m.avatar}
        <input type="file" accept="image/*" className="min-h-11" onChange={(e) => { avatar.clear(); avatar.add(e.target.files, teenCopy.uploading); }} />
        {avatar.images[0] && <span className="font-normal text-fg-muted">{avatar.images[0].status === "uploading" ? teenCopy.uploading : avatar.images[0].error ?? avatar.images[0].name}</span>}
      </label>
      <FormAlert message={msg?.text} tone={msg?.tone} />
      <Button type="submit" disabled={avatar.busy} className="self-start bg-teen hover:bg-teen-hover">{m.profileSubmit}</Button>
    </form>
  );
}
