import type { Space } from "./auth";
import type { AuthorSummary } from "./post";

// The signed-in user as the Main layout knows it (header, composer, menus).
// `canCreate` is the server's is_verified (AC-M1-29); `verified` is the public badge.
// `space` picks the frame: teen accounts never get the Main navigation.
export type Me = AuthorSummary & { space: Space; canCreate: boolean; unreadNotifications: number };
