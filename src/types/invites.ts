// Invite links (spec data 8 invite_links / invite_stats, AC-M6-01, AC-M6-02).
export const MAX_INVITES = 5;

export type InviteLink = { id: string; code: string; url: string; joined: number; createdAt: string };
export type InviteOverview = { links: InviteLink[]; max: number; joinedTotal: number };
