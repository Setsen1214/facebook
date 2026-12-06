// Teen space and parent-link shapes returned by the M5 services (spec features M5).

export type ParentLinkStatus = "invited" | "accepted" | "approved" | "rejected" | "revoked" | "expired";

export type ParentLink = {
  id: string;
  teenId: string;
  parentId: string | null;
  status: ParentLinkStatus;
  approvedAt: string | null;
  expiresAt: string;
  createdAt: string;
};

/** What the parent sees before accepting: the teen's display name and declared birthdate. */
export type ParentLinkPreview = { linkId: string; displayName: string; birthdate: string; expiresAt: string };

export type TeenSettings = { friendRequestsAllowed: boolean; groupJoinAllowed: boolean; dmAllowed: boolean };

export type TeenProfile = {
  userId: string;
  displayName: string;
  avatarPath: string | null;
  hobbies: string[];
  handleCode: string | null;
  approved: boolean;
};

export type TeenFriend = { userId: string; displayName: string };
export type TeenFriendRequest = { id: string; userId: string; displayName: string; incoming: boolean };

/** Parent dashboard view of one teen (from parent_overview; no posts, no messages). */
export type ParentOverview = {
  teenId: string;
  displayName: string;
  approved: boolean;
  friends: TeenFriend[];
  groups: { id: string; name: string; kind: string; status: string }[];
  settings: TeenSettings;
};

export type TeenPostKind = "lifestyle" | "hobby" | "homework";
export type TeenPost = {
  id: string;
  authorId: string;
  authorName: string;
  groupId: string | null;
  kind: TeenPostKind;
  body: string;
  status: "pending" | "visible" | "hidden" | "removed";
  images: string[];
  createdAt: string;
  mine: boolean;
  /** Seeded demo post (AC-M6-16). */
  isDemo?: boolean;
};
export type TeenComment = { id: string; postId: string; authorId: string; authorName: string; body: string; createdAt: string };
export type TeenGroup = { id: string; name: string; kind: "hobby" | "homework"; description: string | null; status: "pending" | "active" | "rejected"; member: boolean };

/** Staff pre-moderation item (pending teen post or group). */
export type TeenQueueItem = {
  type: "post" | "group";
  id: string;
  authorId: string;
  text: string;
  /** Signed image URLs of a pending image post (10 min). */
  images: string[];
  priority: "urgent" | "normal";
  createdAt: string;
  ageHours: number;
  slaBreached: boolean;
};
export type SpotCheckLink = { id: string; teenId: string; parentId: string | null; approvedAt: string; birthdateAttested: boolean };
