import type { SignupConsent } from "@/config/consent-versions";

// Consent labels (spec 6.1). TODO(OI-4): final wording after legal review.
export const consentLabels: Record<SignupConsent, string> = {
  terms: "Үйлчилгээний нөхцөлийг зөвшөөрч байна.",
  privacy: "Нууцлалын бодлоготой танилцаж, зөвшөөрч байна.",
  cross_border:
    "Миний мэдээлэл гадаадад байрлах үйлчилгээ үзүүлэгчдэд (Supabase — Өмнөд Солонгос, Vercel болон Vercel Analytics (хуудас үзэлтийн нэргүй статистик) — АНУ болон дэлхий даяар, Resend — АНУ) боловсруулагдахыг зөвшөөрч байна.",
};

export const consentLinks: Record<SignupConsent, { href: string; label: string }> = {
  terms: { href: "/terms", label: "Үйлчилгээний нөхцөл" },
  privacy: { href: "/privacy", label: "Нууцлалын бодлого" },
  cross_border: { href: "/privacy#cross-border", label: "Гадаад руу дамжуулах тухай" },
};

export const consentCopy = {
  legend: "Зөвшөөрөл",
  required: "Бүртгүүлэхийн тулд энэ зөвшөөрөл шаардлагатай.",
  readMore: "Дэлгэрэнгүй унших",
} as const;
