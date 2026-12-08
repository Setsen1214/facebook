import type { Metadata } from "next";
import type { ReactNode } from "react";
import { adminCopy } from "@/lib/i18n/copy/admin";

// /admin/* (spec features M1). Never indexed. Staff pages render AdminShell themselves, so
// /admin/login (also under this layout) stays a plain page.
export function generateMetadata(): Metadata {
  return { title: adminCopy.shellTitle, robots: { index: false, follow: false } };
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
