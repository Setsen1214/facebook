"use client";

import { useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { sendMessage } from "@/server/actions/messages.actions";
import { uploadImage } from "@/server/actions/uploads.actions";
import type { Message } from "@/types/message";

// Sending a DM (AC-M2-23): an optional image goes through the shared upload action
// (re-encoded first, then the server's size, type and magic-byte checks), then
// sendMessage. Each pending message stays in the outbox as "sending" or "failed" (with
// retry) until the server accepts it.

export type Outgoing = { tempId: string; body: string; file: File | null; status: "sending" | "failed"; error: string | null };

async function upload(conversationId: string, file: File): Promise<{ path: string } | { error: string }> {
  let blob: Blob = file;
  try {
    blob = await compressImage(file);
  } catch {
    // Not decodable here: the server's checks decide.
  }
  const form = new FormData();
  form.append("kind", "dm");
  form.append("conversationId", conversationId);
  form.append("file", new File([blob], blob === file ? file.name : "dm.jpg", { type: blob.type || file.type }));
  const res = await uploadImage(form);
  return res.ok ? res.data : { error: res.error.fields?.file ?? res.error.message };
}

export function useSendMessage(conversationId: string, onSent: (message: Message) => void) {
  const [outbox, setOutbox] = useState<Outgoing[]>([]);
  const update = (tempId: string, patch: Partial<Outgoing> | null) =>
    setOutbox((list) => (patch ? list.map((o) => (o.tempId === tempId ? { ...o, ...patch } : o)) : list.filter((o) => o.tempId !== tempId)));

  async function deliver(item: Outgoing) {
    update(item.tempId, { status: "sending", error: null });
    let imagePath: string | undefined;
    if (item.file) {
      const up = await upload(conversationId, item.file);
      if ("error" in up) return update(item.tempId, { status: "failed", error: up.error });
      imagePath = up.path;
    }
    const res = await sendMessage({ conversationId, body: item.body || undefined, imagePath });
    if (!res.ok) return update(item.tempId, { status: "failed", error: res.error.fields?.body ?? res.error.message });
    update(item.tempId, null);
    onSent(res.data);
  }

  function send(body: string, file: File | null) {
    const item: Outgoing = { tempId: `tmp-${Date.now()}-${Math.random()}`, body: body.trim(), file, status: "sending", error: null };
    setOutbox((list) => [...list, item]);
    void deliver(item);
  }

  const retry = (tempId: string) => {
    const item = outbox.find((o) => o.tempId === tempId);
    if (item) void deliver(item);
  };

  return { outbox, send, retry, discard: (tempId: string) => update(tempId, null) };
}
