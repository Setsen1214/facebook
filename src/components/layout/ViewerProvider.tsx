"use client";

import type { ReactNode } from "react";
import { ViewerContext } from "@/hooks/useViewer";
import type { Me } from "@/types/me";

// Makes the signed-in user (from the Main layout's server render) available to hooks.
export function ViewerProvider({ me, children }: { me: Me; children: ReactNode }) {
  return <ViewerContext.Provider value={me}>{children}</ViewerContext.Provider>;
}
