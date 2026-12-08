// English copy; mirrors locales/mn/settings.ts (same keys).
export const settingsCopy = {
  title: "Settings",
  passwordSection: "Change password",
  passwordSubmit: "Change password",
  emailSection: "Change email",
  emailSubmit: "Change email",
  emailHint: "A confirmation link will be sent to the new address. Your current email stays active until you confirm.",
  sessionsSection: "Signed-in devices",
  sessionsBody: "Signs you out on all other devices. You'll be signed out on this device too.",
  exportSection: "Download my data",
  exportBody: "Download your profile, consents and other data as a JSON file. Re-enter your password. 3 times per day.",
  exportSubmit: "Download",
  exportStarted: "Download started.",
  deleteSection: "Delete account",
  deleteBody:
    "Your account is deactivated immediately and your content is hidden. You can cancel within 30 days. After that, your personal data is permanently deleted.",
  deleteConfirm: "I want to delete my account",
  deleteSubmit: "Delete account",
  securitySection: "Security",
  securityLink: "Set up two-factor authentication",
} as const;

export const deletionCopy = {
  title: "Account deletion request",
  pending: "Your account is deactivated. Your personal data will be permanently deleted on {date}.",
  cancelHint: "If you cancel before then, your account will be restored.",
  cancel: "Cancel deletion request",
  cancelled: "Deletion request cancelled. Your account has been restored.",
  none: "You have no open deletion request.",
  toSettings: "Back to settings",
} as const;
