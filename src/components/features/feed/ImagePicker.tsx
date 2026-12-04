"use client";

import { useId } from "react";
import type { PickedImage } from "@/hooks/useImageUploads";
import { t } from "@/lib/i18n/format";
import { feedCopy } from "@/lib/i18n/mn/feed";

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
              <img src={img.preview} alt={t(feedCopy.imagePreview, { n: i + 1 })} className="aspect-square w-full rounded-lg object-cover" />
              {img.status === "uploading" && <span role="status" className="absolute inset-x-0 bottom-0 bg-white/90 text-center text-xs">{feedCopy.uploading}</span>}
              {img.error && <span role="alert" className="block text-xs text-red-700">{img.error}</span>}
              <button
                type="button"
                onClick={() => onRemove(img.id)}
                aria-label={`${feedCopy.removeImage} ${i + 1}`}
                className="absolute right-0 top-0 inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <label htmlFor={id} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-blue-800 hover:bg-blue-50 focus-within:ring-4 focus-within:ring-blue-500">
          <span aria-hidden="true">🖼</span>
          {feedCopy.addImage}
          <span className="text-gray-700">({t(feedCopy.imagesLeft, { n: left })})</span>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { onAdd(e.target.files); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}
