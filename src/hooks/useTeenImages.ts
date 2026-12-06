"use client";

import { useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { uploadImage } from "@/server/actions/uploads.actions";

// Teen image picks (AC-M5-12, AC-M5-20): each file is re-encoded as WebP in the browser
// (EXIF stripped; the teen-media bucket takes WebP only) and uploaded alone to the
// caller's private folder. The server checks size, type and magic bytes again.

export type TeenImage = { id: string; name: string; path: string | null; status: "uploading" | "done" | "error"; error: string | null };

async function send(file: File) {
  const blob = await compressImage(file, "image/webp");
  const form = new FormData();
  form.append("kind", "teen_media");
  form.append("file", new File([blob], "teen.webp", { type: "image/webp" }));
  return uploadImage(form);
}

export function useTeenImages(max: number) {
  const [images, setImages] = useState<TeenImage[]>([]);
  const patch = (id: string, change: Partial<TeenImage>) => setImages((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)));

  function add(files: FileList | null, failed: string) {
    for (const file of Array.from(files ?? []).slice(0, Math.max(0, max - images.length))) {
      const id = `${Date.now()}-${Math.random()}`;
      setImages((list) => [...list, { id, name: file.name, path: null, status: "uploading", error: null }]);
      send(file)
        .then((res) => patch(id, res.ok ? { path: res.data.path, status: "done" } : { status: "error", error: res.error.fields?.file ?? res.error.message }))
        .catch(() => patch(id, { status: "error", error: failed }));
    }
  }

  return {
    images,
    add,
    remove: (id: string) => setImages((list) => list.filter((i) => i.id !== id)),
    clear: () => setImages([]),
    paths: images.flatMap((i) => (i.path ? [i.path] : [])),
    busy: images.some((i) => i.status === "uploading"),
  };
}
