"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useIdImages } from "@/hooks/useIdImages";
import { reviewCopy as t } from "@/lib/i18n/mn/verification-admin";
import { cn } from "@/lib/utils";

// Front and selfie side by side (stacked on phones) with a zoom toggle (AC-M1-33).
// Images come from short-lived signed URLs; when they expire the reviewer reloads.
export function ImageCompare({ requestId }: { requestId: string }) {
  const { state, reload, expire } = useIdImages(requestId);
  const [zoom, setZoom] = useState(false);

  if (state.status === "loading") return <p role="status" className="text-gray-700">{t.loadingImages}</p>;
  if (state.status !== "ready") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-gray-900">{state.status === "expired" ? t.imagesExpired : state.message}</p>
        <Button variant="secondary" onClick={() => void reload()}>{t.reload}</Button>
      </div>
    );
  }
  const items = [
    { label: t.front, src: state.urls.frontUrl },
    { label: t.selfie, src: state.urls.selfieUrl },
  ];
  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" size="sm" aria-pressed={zoom} onClick={() => setZoom((z) => !z)} className="self-start">
        {t.zoom}
      </Button>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((i) => (
          <figure key={i.label} className="overflow-auto rounded-lg border border-gray-200 bg-white p-2">
            {/* Signed URLs from Storage: next/image would proxy and cache them, which we must not do. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.src} alt={i.label} onError={expire} referrerPolicy="no-referrer"
              className={cn("mx-auto max-w-none", zoom ? "w-[200%]" : "w-full")} />
            <figcaption className="mt-1 text-sm text-gray-700">{i.label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
