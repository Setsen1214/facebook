"use client";

import { useEffect } from "react";
import { ui } from "@/lib/i18n/mn/ui";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export type ToastTone = "info" | "success" | "error";

export type ToastProps = {
  message: string;
  tone?: ToastTone;
  onClose: () => void;
  /** Auto-dismiss delay in ms; 0 keeps it open. Errors stay until dismissed. */
  durationMs?: number;
};

const TONES: Record<ToastTone, string> = {
  info: "border-blue-700",
  success: "border-green-700",
  error: "border-red-700",
};

// Errors use role="alert" (assertive); others role="status" (polite).
export function Toast({ message, tone = "info", onClose, durationMs = 5000 }: ToastProps) {
  const sticky = tone === "error" || durationMs === 0;

  useEffect(() => {
    if (sticky) return;
    const timer = setTimeout(onClose, durationMs);
    return () => clearTimeout(timer);
  }, [sticky, durationMs, onClose]);

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3",
        "rounded-lg border-l-4 bg-white p-3 text-gray-900 shadow-lg md:bottom-6",
        TONES[tone],
      )}
    >
      <p>{message}</p>
      <Button variant="ghost" size="sm" onClick={onClose} aria-label={ui.dismiss}>
        <span aria-hidden="true">×</span>
      </Button>
    </div>
  );
}
