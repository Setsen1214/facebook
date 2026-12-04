"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { ImagePicker } from "@/components/features/feed/ImagePicker";
import { useImageUploads } from "@/hooks/useImageUploads";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import { upsertProduct } from "@/server/actions/business.actions";
import type { Product } from "@/types/business";

// Add or edit a product (AC-M2-03, owner only): name, whole-tugrik price, description
// and one image. The price is typed as text ("12,500" works) and stored as an integer.
type Props = { businessId: string; product?: Product; onClose: () => void; onSaved: (p: Product) => void };

export function ProductForm({ businessId, product, onClose, onSaved }: Props) {
  const image = useImageUploads("product", 1);
  const [form, setForm] = useState({ name: product?.name ?? "", priceMnt: product ? String(product.priceMnt) : "", description: product?.description ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    setPending(true);
    const res = await upsertProduct({ ...form, id: product?.id, businessId, ...(image.paths[0] ? { imagePath: image.paths[0] } : {}) });
    setPending(false);
    if (!res.ok) return setErrors(res.error.fields ?? { _form: res.error.message });
    onSaved(res.data);
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={product ? m.editProduct : m.addProduct}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Input label={m.productName} value={form.name} onChange={set("name")} error={errors.name} required />
        <Input label={m.price} value={form.priceMnt} onChange={set("priceMnt")} inputMode="numeric" error={errors.priceMnt} required />
        <Textarea label={m.description} value={form.description} onChange={set("description")} error={errors.description} />
        <fieldset>
          <legend className="text-sm font-medium text-gray-900">{m.productImage}</legend>
          <ImagePicker images={image.images} max={1} onAdd={image.add} onRemove={image.remove} />
        </fieldset>
        {errors._form && <p role="alert" className="text-sm text-red-700">{errors._form}</p>}
        <Button type="submit" loading={pending} disabled={image.busy}>{product ? m.editProduct : m.addProduct}</Button>
      </form>
    </Modal>
  );
}
