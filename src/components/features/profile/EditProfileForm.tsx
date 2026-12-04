"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { ImagePicker } from "@/components/features/feed/ImagePicker";
import { useImageUploads } from "@/hooks/useImageUploads";
import { profileCopy as m } from "@/lib/i18n/mn/profile";
import { updateProfile } from "@/server/actions/profile.actions";
import type { Profile } from "@/types/profile";

// Edit own display name, bio (300), city and avatar (AC-M2-01). The handle is not editable.
export function EditProfileForm({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const router = useRouter();
  const avatar = useImageUploads("avatar", 1);
  const [form, setForm] = useState({ displayName: profile.displayName, bio: profile.bio ?? "", city: profile.city ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    setPending(true);
    const res = await updateProfile({ ...form, ...(avatar.paths[0] ? { avatarPath: avatar.paths[0] } : {}) });
    setPending(false);
    if (!res.ok) return setErrors(res.error.fields ?? { _form: res.error.message });
    onClose();
    router.refresh();
  }

  return (
    <Modal open onClose={onClose} title={m.edit}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Input label={m.displayName} value={form.displayName} onChange={set("displayName")} error={errors.displayName} required />
        <Textarea label={m.bio} value={form.bio} onChange={set("bio")} counter={{ value: form.bio.length, max: 300 }} error={errors.bio} />
        <Input label={m.city} value={form.city} onChange={set("city")} error={errors.city} />
        <fieldset>
          <legend className="text-sm font-medium text-gray-900">{m.avatar}</legend>
          <ImagePicker images={avatar.images} max={1} onAdd={avatar.add} onRemove={avatar.remove} />
          {errors.avatarPath && <p role="alert" className="text-sm text-red-700">{errors.avatarPath}</p>}
        </fieldset>
        {errors._form && <p role="alert" className="text-sm text-red-700">{errors._form}</p>}
        <Button type="submit" loading={pending} disabled={avatar.busy}>{m.save}</Button>
      </form>
    </Modal>
  );
}
