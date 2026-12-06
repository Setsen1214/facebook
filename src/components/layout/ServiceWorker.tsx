"use client";

import { useEffect } from "react";
import { isProduction } from "@/config/env";

// Registers public/sw.js (offline fallback page, AC-M6-04) in production builds only.
export function ServiceWorker() {
  useEffect(() => {
    if (!isProduction || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}
