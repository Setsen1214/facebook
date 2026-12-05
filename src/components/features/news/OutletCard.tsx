import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import type { Outlet } from "@/types/news";
import { FollowButton } from "./FollowButton";

// One approved outlet (AC-M4-05): name with the verified-outlet badge, description and the
// follow control. Demo outlets carry the "Demo" label (AC-M6-16).
export function OutletCard({ outlet }: { outlet: Outlet }) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-lg font-semibold text-gray-900">
          <Link href={`/news/o/${outlet.slug}`} className="underline-offset-4 hover:underline">{outlet.name}</Link>
        </h2>
        <p className="flex flex-wrap gap-1">
          <Badge tone="success">{m.approvedBadge}</Badge>
          {outlet.isDemo && <Badge tone="warning">{m.demo}</Badge>}
        </p>
        <p className="text-gray-900">{outlet.description}</p>
      </div>
      <FollowButton outletId={outlet.id} name={outlet.name} following={outlet.following} />
    </article>
  );
}
