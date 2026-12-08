// English copy; mirrors locales/mn/errors.ts (same keys).
import type { ErrorCode } from "@/types/api";

export const errorMessages: Record<ErrorCode, string> = {
  VALIDATION: "Please check what you entered.",
  UNAUTHENTICATED: "Log in to continue.",
  FORBIDDEN: "You don't have permission to do this.",
  NOT_FOUND: "We couldn't find what you were looking for.",
  CONFLICT: "This has already been done.",
  RATE_LIMITED: "Too many attempts. Wait a moment and try again.",
  NOT_VERIFIED: "Verify your identity to do this.",
  AGE_RESTRICTED: "This isn't available due to age restrictions.",
  SUSPENDED: "Your account is suspended.",
  MFA_REQUIRED: "Enter your two-step verification code.",
  INTERNAL: "Something went wrong. Please try again.",
};
