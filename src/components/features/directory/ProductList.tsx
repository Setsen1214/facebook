"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMnt } from "@/lib/money";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import { common } from "@/lib/i18n/copy/common";
import { deleteProduct } from "@/server/actions/business.actions";
import type { Product } from "@/types/business";
import { ProductForm } from "./ProductForm";

// Products of a business (AC-M2-03): price with ₮ and thousands separators. The owner can
// add, edit and delete; others only read.
export function ProductList({ businessId, initial, isOwner }: { businessId: string; initial: Product[]; isOwner: boolean }) {
  const [products, setProducts] = useState(initial);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const saved = (p: Product) => setProducts((list) => (list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]));

  async function remove(id: string) {
    if (!window.confirm(m.deleteProductConfirm)) return;
    const res = await deleteProduct({ id });
    if (res.ok) setProducts((list) => list.filter((p) => p.id !== id));
  }

  return (
    <section aria-labelledby="products-title" className="mt-4">
      <div className="flex items-center justify-between">
        <h2 id="products-title" className="text-lg font-semibold text-fg">{m.products}</h2>
        {isOwner && <Button size="sm" onClick={() => setEditing("new")}>{m.addProduct}</Button>}
      </div>
      {products.length === 0 ? <EmptyState title={m.noProducts} /> : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p.id} data-testid="product" className="rounded-2xl border border-line bg-surface p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- public Storage URL */}
              {p.imageUrl && <img src={p.imageUrl} alt={p.name} loading="lazy" className="mb-2 h-40 w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />}
              <h3 className="font-semibold text-fg">{p.name}</h3>
              <p className="font-medium text-link">{formatMnt(p.priceMnt)}</p>
              {p.description && <p className="mt-1 text-sm text-fg">{p.description}</p>}
              {isOwner && (
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(p)}>{common.edit}</Button>
                  <Button size="sm" variant="ghost" onClick={() => void remove(p.id)}>{common.delete}</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && <ProductForm businessId={businessId} product={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </section>
  );
}
