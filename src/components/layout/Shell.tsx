import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { OfflineBanner } from "./OfflineBanner";
import { Sidebar } from "./Sidebar";
import type { NavItem } from "@/types/nav";

export type ShellProps = {
  nav: NavItem[];
  headerActions?: ReactNode;
  children: ReactNode;
};

// App frame: header, offline banner, sidebar (desktop) or bottom tabs (mobile), main.
export function Shell({ nav, headerActions, children }: ShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header actions={headerActions} />
      <OfflineBanner />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-4 py-4">
        <Sidebar items={nav} />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-20 focus:outline-none md:pb-4">
          {children}
        </main>
      </div>
      <BottomNav items={nav} />
    </div>
  );
}
