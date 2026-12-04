import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MainFrame } from "@/components/layout/MainFrame";
import { ViewerProvider } from "@/components/layout/ViewerProvider";
import { getMe } from "@/server/services/me.service";

// Layout of the signed-in Main pages (spec features M2 routes). The proxy already sends
// signed-out visitors to /login; this is the second check. The signed-in user's summary
// is passed to client components through ViewerProvider.
export default async function MainLayout({ children }: { children: ReactNode }) {
  const me = await getMe();
  if (!me.ok) redirect("/login");
  return (
    <ViewerProvider me={me.data}>
      <MainFrame me={me.data}>{children}</MainFrame>
    </ViewerProvider>
  );
}
