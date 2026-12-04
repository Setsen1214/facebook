import type { SignupConsent } from "@/config/consent-versions";

// Auth types shared by validators, services, actions and forms (spec features M1).

export type Space = "teen" | "main";
export type Role = "user" | "moderator" | "admin";
export type AccountStatus = "active" | "suspended" | "banned" | "deactivated" | "deleted";

/**
 * Metadata sent with signUp. Read by the DB trigger `handle_new_user` (m1_trg_signup).
 * Never carries a role: roles live only in `user_roles`.
 */
export type SignupMetadata = {
  display_name: string;
  birthdate: string;
  ref_source?: string;
  consents: Record<SignupConsent, string>;
};

export type RegisterResult = { next: "verify-email" };
export type LoginResult = { redirectTo: string };
export type ChangeEmailResult = { pendingConfirmation: true };
export type Empty = Record<string, never>;
/** deleteAccount: ISO date after which the account is anonymized (AC-M1-20). */
export type DeleteAccountResult = { anonymizeBy: string };
/** Open deletion request of the signed-in user, or null. */
export type DeletionStatus = { requestedAt: string; anonymizeBy: string } | null;

/** What the login redirect needs to know about the signed-in user. */
export type SessionProfile = { space: Space; role: Role; status: AccountStatus };
