"use client";

import { createContext, useContext } from "react";

/** Live unread-notification count, or null outside an UnreadProvider (teen space, public). */
export const UnreadContext = createContext<number | null>(null);

export function useUnreadCount(): number | null {
  return useContext(UnreadContext);
}
