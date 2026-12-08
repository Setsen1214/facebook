import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { PublicTopBar } from "@/components/layout/PublicTopBar";
import { SkipLink } from "@/components/layout/SkipLink";

// Signed-out auth pages (login, register, password reset, email check): one centred card.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <SkipLink />
      <PublicTopBar />
      <div className="flex flex-1 justify-center px-4 py-6 sm:py-12">
        <div className="h-fit w-full max-w-md rounded-3xl border border-transparent bg-surface p-6 shadow-lg sm:p-8">{children}</div>
      </div>
      <Footer />
    </div>
  );
}
