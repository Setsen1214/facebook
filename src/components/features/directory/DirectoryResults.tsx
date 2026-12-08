"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import type { Business } from "@/types/business";
import { BusinessCard } from "./BusinessCard";

// Directory results (AC-M2-18): GET /api/directory with the filters, infinite list.
export function DirectoryResults({ category, city }: { category?: string; city?: string }) {
  const list = useApiList<Business>("/directory", { category, city });
  return (
    <InfiniteList list={list} label={m.directory} empty={<EmptyState title={m.empty} />}
      renderItem={(b) => <BusinessCard business={b} />} />
  );
}
