import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import type { Business } from "@/types/business";

// One business in the directory, search results and a profile's businesses tab (AC-M2-18).
export function BusinessCard({ business }: { business: Business }) {
  return (
    <article data-testid="business-card" className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <Avatar name={business.name} src={business.avatarUrl} />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-gray-900">
          <Link href={`/b/${business.id}`} className="hover:underline">{business.name}</Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-700">
          {business.categoryName && <Badge tone="neutral">{business.categoryName}</Badge>}
          {business.city && <span>{business.city}</span>}
        </p>
        {business.bio && <p className="mt-2 line-clamp-2 text-sm text-gray-900">{business.bio}</p>}
      </div>
    </article>
  );
}
