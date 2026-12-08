"use client";

import { useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { uploadIdImage } from "@/server/actions/verification.actions";

// One ID image: re-encode in the browser (strips EXIF, max 1600 px, 1.5 MB), then the
// upload action. If the browser cannot decode the file it is sent as is, and the server's
// size/type/magic-byte checks decide (AC-M1-31).

const MAX_RAW_BYTES = 4 * 1024 * 1024;
export type UploadState = { status: "idle" | "uploading" | "done" | "error"; path: string | null; error: string | null };

export function useIdUpload(kind: "front" | "selfie") {
  const [state, setState] = useState<UploadState>({ status: "idle", path: null, error: null });

  async function choose(file: File | undefined) {
    if (!file) return;
    setState({ status: "uploading", path: null, error: null });
    let body: Blob = file;
    let name = file.name;
    try {
      body = await compressImage(file);
      name = `${kind}.jpg`;
    } catch {
      // Not decodable here: let the server reject or accept the original bytes.
    }
    if (body.size > MAX_RAW_BYTES) return setState({ status: "error", path: null, error: t.fileTooBig });
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", new File([body], name, { type: body.type || file.type }));
    const res = await uploadIdImage(form);
    if (res.ok) return setState({ status: "done", path: res.data.path, error: null });
    setState({ status: "error", path: null, error: res.error.fields?.file ?? res.error.message });
  }

  return { ...state, choose };
}
