"use client";

import { createContext, useContext } from "react";
import type { Me } from "@/types/me";

// The signed-in user for client components under the Main layout (ViewerProvider).

export const ViewerContext = createContext<Me | null>(null);

export function useViewer(): Me {
  const me = useContext(ViewerContext);
  if (!me) throw new Error("useViewer outside ViewerProvider");
  return me;
}
