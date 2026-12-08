import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";

/** Mobile header (below md): mark on the left, actions (bell, avatar) on the right. */
export function MobileTopBar({ actions }: { actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center justify-between px-3">
        <BrandMark />
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </div>
    </header>
  );
}
