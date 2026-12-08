"use client";

import { Icon } from "@/components/ui/Icon";
import { useId } from "react";
import type { PickedImage } from "@/hooks/useImageUploads";
import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/copy/feed";

// Up to 4 images with previews and remove buttons (AC-M2-04). The file input is a real,
// labeled control; upload errors are shown next to each preview.
export type ImagePickerProps = { images: PickedImage[]; max: number; onAdd: (files: FileList | null) => void; onRemove: (id: string) => void };

export function ImagePicker({ images, max, onAdd, onRemove }: ImagePickerProps) {
  const id = useId();
  const left = max - images.length;
  return (
    <div className="flex flex-col gap-2">
      {images.length > 0 && (
        <ul className="grid grid-cols-4 gap-2">
          {images.map((img, i) => (
            <li key={img.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
              <img src={img.preview} alt={t(feedCopy.imagePreview, { n: i + 1 })} className="aspect-square w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
              {img.status === "uploading" && <span role="status" className="absolute inset-x-0 bottom-0 bg-surface/90 text-center text-xs">{feedCopy.uploading}</span>}
              {img.error && <span role="alert" className="block text-xs text-danger">{img.error}</span>}
              <button
                type="button"
                onClick={() => onRemove(img.id)}
                aria-label={`${feedCopy.removeImage} ${i + 1}`}
                className="absolute right-0 top-0 inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <label htmlFor={id} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-medium text-link transition-[background-color] duration-150 ease-out hover:bg-primary-soft focus-within:ring-4 focus-within:ring-ring/40">
          <Icon name="image" size={20} />
          {feedCopy.addImage}
          <span className="text-fg-subtle max-sm:sr-only">({t(feedCopy.imagesLeft, { n: left })})</span>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { onAdd(e.target.files); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}
