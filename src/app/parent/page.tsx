import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ParentDashboard } from "@/components/features/teen/ParentDashboard";
import { MainFrame } from "@/components/layout/MainFrame";
import { ViewerProvider } from "@/components/layout/ViewerProvider";
import { parentCopy as m } from "@/lib/i18n/copy/teen-parent";
import { COMING_SOON } from "@/lib/middleware/space-gate";
import { isFeatureOn } from "@/server/services/flags.service";
import { getMe } from "@/server/services/me.service";
import { parentDashboard } from "@/server/services/parent-dashboard.service";

// /parent (spec features M5, AC-M5-14, AC-M5-15): the linked parent's dashboard inside the
// Main frame. The proxy keeps teens and signed-out visitors out and shows coming-soon while
// the flag is off. No message route exists for parents.
export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default async function ParentPage() {
  if (!(await isFeatureOn("teen_space"))) redirect(COMING_SOON);
  const me = await getMe();
  if (!me.ok) redirect("/login");
  if (me.data.space === "teen") redirect("/teen");
  const dash = await parentDashboard();
  return (
    <ViewerProvider me={me.data}>
      <MainFrame me={me.data}>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
          <h1 className="mb-3 text-xl font-bold text-fg">{m.title}</h1>
          <ParentDashboard teens={dash.ok ? dash.data.teens : []} />
        </main>
      </MainFrame>
    </ViewerProvider>
  );
}
