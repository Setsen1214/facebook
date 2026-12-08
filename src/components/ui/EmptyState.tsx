import type { ReactNode } from "react";
import { common } from "@/lib/i18n/copy/common";
import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ title = common.empty, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      <p className="text-lg font-semibold text-fg">{title}</p>
      {description && <p className="max-w-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
