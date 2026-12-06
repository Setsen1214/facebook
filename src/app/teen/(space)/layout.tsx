import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { TeenShell } from "@/components/layout/TeenShell";
import { ViewerProvider } from "@/components/layout/ViewerProvider";
import { COMING_SOON } from "@/lib/middleware/space-gate";
import { isFeatureOn } from "@/server/services/flags.service";
import { getMe } from "@/server/services/me.service";

// Layout of the teen space (spec features M5, AC-M5-01, AC-M5-02). The proxy already
// gates /teen; this is the second check: flag off shows coming-soon, signed-out goes to
// /login, and a Main account gets 404 (the teen space does not exist for it).
export default async function TeenLayout({ children }: { children: ReactNode }) {
  if (!(await isFeatureOn("teen_space"))) redirect(COMING_SOON);
  const me = await getMe();
  if (!me.ok) redirect("/login");
  if (me.data.space !== "teen") notFound();
  return (
    <ViewerProvider me={me.data}>
      <TeenShell>{children}</TeenShell>
    </ViewerProvider>
  );
}
