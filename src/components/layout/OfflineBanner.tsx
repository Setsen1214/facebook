"use client";

import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { common } from "@/lib/i18n/mn/common";

// Shown while offline (AC-M6-04 support). Announced politely.
export function OfflineBanner() {
  const online = useOnlineStatus();
  return (
    <div role="status" aria-live="polite">
      {!online && <p className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-900">{common.offline}</p>}
    </div>
  );
}
