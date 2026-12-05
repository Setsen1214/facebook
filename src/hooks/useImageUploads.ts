"use client";

import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { uploadImage } from "@/server/actions/uploads.actions";

// Image picks for posts, products and avatars (AC-M2-04, AC-M1-31): each file is
// re-encoded in the browser (EXIF stripped), then sent alone through uploadImage, where
// the server checks size, type and magic bytes. Previews use object URLs, revoked on
// remove and unmount.

export type UploadKind = "post" | "product" | "avatar" | "listing" | "scam_evidence" | "outlet_cert";
export type PickedImage = { id: string; preview: string; path: string | null; status: "uploading" | "done" | "error"; error: string | null };

async function send(kind: UploadKind, file: File, folderId?: string) {
  let blob: Blob = file;
  try {
    blob = await compressImage(file);
  } catch {
    // Not decodable here: the server's checks decide.
  }
  const form = new FormData();
  form.append("kind", kind);
  if (folderId) form.append(kind === "outlet_cert" ? "outletId" : "reportId", folderId);
  form.append("file", new File([blob], blob === file ? file.name : `${kind}.jpg`, { type: blob.type || file.type }));
  return uploadImage(form);
}

export type ExistingImage = { path: string; url: string };
const existing = (list: ExistingImage[]): PickedImage[] =>
  list.map((e) => ({ id: e.path, preview: e.url, path: e.path, status: "done", error: null }));

/**
 * `folderId` names the private folder: a scam report id (scam_evidence) or an outlet id
 * (outlet_cert). `initial`
 * lists already stored images (edit forms); they start as uploaded, in that order.
 */
export function useImageUploads(kind: UploadKind, max: number, folderId?: string, initial: ExistingImage[] = []) {
  const [images, setImages] = useState<PickedImage[]>(() => existing(initial));
  const live = useRef(images);
  useEffect(() => {
    live.current = images;
  });
  useEffect(() => () => live.current.forEach((i) => URL.revokeObjectURL(i.preview)), []);

  const patch = (id: string, change: Partial<PickedImage>) => setImages((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)));

  function add(files: FileList | File[] | null) {
    const room = max - live.current.length;
    for (const file of Array.from(files ?? []).slice(0, Math.max(0, room))) {
      const id = `${Date.now()}-${Math.random()}`;
      setImages((list) => [...list, { id, preview: URL.createObjectURL(file), path: null, status: "uploading", error: null }]);
      void send(kind, file, folderId).then((res) =>
        res.ok ? patch(id, { status: "done", path: res.data.path }) : patch(id, { status: "error", error: res.error.fields?.file ?? res.error.message }),
      );
    }
  }

  function remove(id: string) {
    const item = live.current.find((i) => i.id === id);
    if (item) URL.revokeObjectURL(item.preview);
    setImages((list) => list.filter((i) => i.id !== id));
  }

  /** Moves an image one place earlier (-1) or later (+1); the order is the display order. */
  function move(id: string, step: -1 | 1) {
    setImages((list) => {
      const from = list.findIndex((i) => i.id === id);
      const to = from + step;
      if (from < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      const [item] = next.splice(from, 1);
      if (item) next.splice(to, 0, item);
      return next;
    });
  }

  function reset() {
    live.current.forEach((i) => URL.revokeObjectURL(i.preview));
    setImages([]);
  }

  const paths = images.flatMap((i) => (i.path ? [i.path] : []));
  return { images, paths, busy: images.some((i) => i.status === "uploading"), add, remove, move, reset, full: images.length >= max };
}
