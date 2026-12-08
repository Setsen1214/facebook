import Link from "next/link";
import { useId } from "react";
import { CountBadge } from "@/components/ui/CountBadge";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types/nav";

/** One entry of the side rail: icon only from md, icon and label from xl. `description` adds an
 * accessible description (e.g. the unread count) and `badge` draws a count over the icon.
 * The accessible name stays the visible label. */
export function RailLink({ item, active, description, badge }: { item: NavItem; active: boolean; description?: string; badge?: number }) {
  const descId = useId();
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={item.label}
      aria-describedby={description ? descId : undefined}
      className={cn(
        "group flex min-h-12 items-center gap-4 rounded-full px-3 text-[17px] xl:pr-5",
        "transition-[background-color,color] duration-150 ease-out",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
        active ? "font-bold text-fg" : "font-medium text-fg-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      {item.icon && (
        <span className="relative inline-flex">
          <Icon name={item.icon} size={24} strong={active} />
          {badge !== undefined && <CountBadge count={badge} className="-right-2.5 -top-2" />}
        </span>
      )}
      <span className="sr-only xl:not-sr-only">{item.label}</span>
      {description && <span id={descId} hidden>{description}</span>}
    </Link>
  );
}
