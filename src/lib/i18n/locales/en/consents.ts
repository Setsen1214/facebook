// English copy; mirrors locales/mn/consents.ts (same keys).
import type { SignupConsent } from "@/config/consent-versions";

export const consentLabels: Record<SignupConsent, string> = {
  terms: "I agree to the Terms of Service.",
  privacy: "I have read and agree to the Privacy Policy.",
  cross_border:
    "I agree that my data may be processed by service providers located abroad (Supabase — South Korea; Vercel and Vercel Analytics (anonymous page view statistics) — USA and worldwide; Resend — USA).",
};

export const consentLinks: Record<SignupConsent, { href: string; label: string }> = {
  terms: { href: "/terms", label: "Terms of Service" },
  privacy: { href: "/privacy", label: "Privacy Policy" },
  cross_border: { href: "/privacy#cross-border", label: "About cross-border transfers" },
};

export const consentCopy = {
  legend: "Consents",
  required: "This consent is required to sign up.",
  readMore: "Read more",
} as const;
