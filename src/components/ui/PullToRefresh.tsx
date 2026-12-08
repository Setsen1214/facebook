"use client";

import { Icon } from "@/components/ui/Icon";
import type { ReactNode } from "react";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { listsCopy } from "@/lib/i18n/copy/lists";
import { Button } from "./Button";

// Touch pull-to-refresh around a list (AC-M2-12) plus a refresh button as the fallback for
// mouse, keyboard and screen-reader users. The status line is announced politely.
export type PullToRefreshProps = { onRefresh: () => Promise<unknown> | void; busy?: boolean; children: ReactNode };

export function PullToRefresh({ onRefresh, busy = false, children }: PullToRefreshProps) {
  const { pull, refreshing, ready, handlers } = usePullToRefresh(onRefresh);
  const active = busy || refreshing;
  const hint = active ? listsCopy.refreshing : ready ? listsCopy.releaseToRefresh : pull > 0 ? listsCopy.pullToRefresh : "";
  return (
    <div {...handlers} data-testid="pull-to-refresh" className="touch-pan-y">
      <div className="flex items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-sm text-fg-muted" style={{ minHeight: pull ? pull / 2 : undefined }}>
          {hint}
        </p>
        <Button variant="ghost" size="sm" onClick={() => void onRefresh()} loading={active}>
          <Icon name="refresh" size={16} />
          {listsCopy.refresh}
        </Button>
      </div>
      <div style={{ transform: pull ? `translateY(${pull}px)` : undefined }} className="transition-transform">
        {children}
      </div>
    </div>
  );
}
