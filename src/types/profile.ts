import type { AuthorSummary } from "./post";

// Profile page shapes (spec features M2 /u/[handle], AC-M2-01, AC-M2-14..16).

export type Profile = AuthorSummary & { bio: string | null; city: string | null; createdAt: string };

/** The viewer's relation to the profile (own follows, mutes and blocks only). */
export type ProfileView = Profile & {
  isSelf: boolean;
  following: boolean;
  followsMe: boolean;
  muted: boolean;
  blockedByMe: boolean;
};
