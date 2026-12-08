import { APP_NAME } from "@/config/site";

// English copy; mirrors locales/mn/teen-mail.ts (same keys).
export const teenMail = {
  subject: `${APP_NAME}: request to approve your child's account`,
  body: (displayName: string, link: string) =>
    [
      "Hello,",
      "",
      `A user named "${displayName}" in the ${APP_NAME} Teen space has asked to add you as their parent or guardian.`,
      "To approve, sign in with your verified account (18 or older) and open the link below:",
      link,
      "",
      "The link works only once and expires in 7 days. If you don't know this person, please ignore this email.",
    ].join("\n"),
} as const;
