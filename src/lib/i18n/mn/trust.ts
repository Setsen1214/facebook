// Trust score copy (spec data 10.3, AC-M3-07). The formula is public; every line below is
// shown in the profile's trust panel. TODO(OI-4): final wording by the team.
export const trustCopy = {
  title: "Итгэлийн оноо",
  scoreOf: "{score}/100",
  explain: "Оноо хэрхэн бодогддог вэ?",
  base: "Суурь оноо: 50",
  formula:
    "Суурь 50 оноо. Баталгаажсан бол +10. Амжилттай гүйлгээ бүрт +2 (дээд тал нь +20). 3-аас дээш үнэлгээтэй бол (дундаж од − 3) × 5 (−10-аас +10). Бүртгэл 90-ээс дээш хоногтой бол +5. Батлагдсан луйврын гомдол бүрт −20 (доод тал нь −60). Оноо 0-100 хооронд байна.",
  parts: {
    verified: "Хэн болох нь баталгаажсан",
    deals: "Амжилттай гүйлгээ: {count}",
    reviews: "Үнэлгээ: {count}, дундаж {average} од",
    reviewsFew: "Үнэлгээ: {count} (3-аас цөөн тул тооцохгүй)",
    account_age: "Бүртгэл 90-ээс дээш хоногтой",
    scam: "Батлагдсан луйврын гомдол: {count}",
  },
  none: "Одоогоор оноо алга.",
  close: "Хаах",
} as const;
