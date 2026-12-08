// English copy; mirrors locales/mn/trust.ts (same keys).
export const trustCopy = {
  title: "Trust score",
  scoreOf: "{score}/100",
  explain: "How is the score calculated?",
  base: "Base score: 50",
  formula:
    "Base score of 50. +10 if verified. +2 for each successful deal (up to +20). With more than 3 reviews, (average stars − 3) × 5 (−10 to +10). +5 if the account is older than 90 days. −20 for each confirmed scam complaint (down to −60). The score stays between 0 and 100.",
  parts: {
    verified: "Identity verified",
    deals: "Successful deals: {count}",
    reviews: "Reviews: {count}, average {average} stars",
    reviewsFew: "Reviews: {count} (fewer than 3, not counted)",
    account_age: "Account older than 90 days",
    scam: "Confirmed scam complaints: {count}",
  },
  none: "No score yet.",
  close: "Close",
} as const;
