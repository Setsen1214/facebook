"use client";

import { Icon } from "@/components/ui/Icon";
import { useId } from "react";
import type { PickedImage } from "@/hooks/useImageUploads";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";

// Listing photos (AC-M3-02): up to `max` (6) with previews, remove and reorder buttons.
// The first photo is the cover. Every control is a real button with a label.
type Props = {
  images: PickedImage[];
  max: number;
  onAdd: (files: FileList | null) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, step: -1 | 1) => void;
};

const btn = "inline-flex size-11 items-center justify-center rounded-lg bg-surface text-fg ring-1 ring-line-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-40";

export function PhotoPicker({ images, max, onAdd, onRemove, onMove }: Props) {
  const id = useId();
  const left = max - images.length;
  return (
    <div className="flex flex-col gap-2">
      {images.length > 0 && (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
              <img src={img.preview} alt={t(m.photoPreview, { n: i + 1 })} className="aspect-square w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
              {img.status === "uploading" && <span role="status" className="text-xs text-fg-muted">{m.uploading}</span>}
              {img.error && <span role="alert" className="text-xs text-danger">{img.error}</span>}
              <div className="flex gap-1">
                <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(img.id, -1)} aria-label={t(m.moveEarlier, { n: i + 1 })}>
                  <Icon name="arrow-left" size={18} />
                </button>
                <button type="button" className={btn} disabled={i === images.length - 1} onClick={() => onMove(img.id, 1)} aria-label={t(m.moveLater, { n: i + 1 })}>
                  <Icon name="arrow-right" size={18} />
                </button>
                <button type="button" className={btn} onClick={() => onRemove(img.id)} aria-label={t(m.removePhoto, { n: i + 1 })}>
                  <span aria-hidden="true">×</span>
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {left > 0 && (
        <label htmlFor={id} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-link ring-1 ring-primary-soft hover:bg-primary-soft focus-within:ring-4 focus-within:ring-ring">
          {m.addPhotos}
          <span className="text-fg-muted">({t(m.photosLeft, { n: left })})</span>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { onAdd(e.target.files); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}
