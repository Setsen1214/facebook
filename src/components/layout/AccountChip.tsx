import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import type { Me } from "@/types/me";

/** Signed-in person at the bottom of the side rail; links to the profile. */
export function AccountChip({ me }: { me: Me }) {
  const href = me.handle ? `/u/${me.handle}` : "/settings";
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-full p-2 xl:pr-4",
        "transition-[background-color] duration-150 ease-out hover:bg-surface-2",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
      )}
    >
      <Avatar name={me.displayName || "?"} src={me.avatarUrl} size="md" />
      <span className="hidden min-w-0 flex-col leading-tight xl:flex">
        <span className="truncate font-semibold text-fg">{me.displayName}</span>
        {me.handle && <span className="truncate text-sm text-fg-subtle">@{me.handle}</span>}
      </span>
    </Link>
  );
}
