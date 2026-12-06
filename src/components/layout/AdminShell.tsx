import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminLogoutButton } from "@/components/features/admin/AdminLogoutButton";
import { adminCopy } from "@/lib/i18n/mn/admin";
import type { StaffLevel } from "@/lib/admin-session";
import { requireStaff } from "@/server/services/admin-guard.service";

// Frame of every staff page (spec features M1 /admin, AC-M1-14, AC-M1-42). The proxy already
// gates /admin; this re-checks the role on the server and hides admin-only links from
// moderators. `level` is the page's own requirement.

const LINKS = [
  { href: "/admin", label: adminCopy.nav.home, level: "moderator" },
  { href: "/admin/verification", label: adminCopy.nav.verification, level: "moderator" },
  { href: "/admin/reports", label: adminCopy.nav.reports, level: "moderator" },
  { href: "/admin/scam", label: adminCopy.nav.scam, level: "moderator" },
  { href: "/admin/outlets", label: adminCopy.nav.outlets, level: "moderator" },
  { href: "/admin/teen", label: adminCopy.nav.teen, level: "moderator" },
  { href: "/admin/users", label: adminCopy.nav.users, level: "admin" },
  { href: "/admin/categories", label: adminCopy.nav.categories, level: "admin" },
  { href: "/admin/sources", label: adminCopy.nav.sources, level: "admin" },
  { href: "/admin/audit", label: adminCopy.nav.audit, level: "admin" },
] as const;

export async function AdminShell({ level = "moderator", children }: { level?: StaffLevel; children: ReactNode }) {
  const staff = await requireStaff(level);
  if (!staff.ok) redirect(staff.error.code === "FORBIDDEN" ? "/forbidden" : "/admin/login");
  const links = LINKS.filter((l) => l.level === "moderator" || staff.data.role === "admin");

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <p className="text-lg font-bold text-gray-900">
            {adminCopy.shellTitle}{" "}
            <span className="text-sm font-normal text-gray-700">({adminCopy.roleLabel[staff.data.role]})</span>
          </p>
          <AdminLogoutButton />
        </div>
        <nav aria-label={adminCopy.navLabel} className="mx-auto max-w-6xl overflow-x-auto px-2">
          <ul className="flex gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center rounded px-3 text-blue-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 p-4 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
