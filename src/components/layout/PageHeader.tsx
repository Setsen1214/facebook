import type { ReactNode } from "react";

/** Sticky title bar at the top of the centre column (below the mobile top bar). */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="sticky top-14 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md md:top-0">
      <h1 className="text-xl font-bold tracking-tight text-fg">{title}</h1>
      {actions}
    </div>
  );
}
