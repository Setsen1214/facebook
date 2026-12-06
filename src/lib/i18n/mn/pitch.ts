import { APP_NAME } from "@/config/site";

// Public pitch deck copy (/pitch). English with Mongolian product terms; the law slides
// live in pitch-laws.ts. Figures cite DataReportal "Digital 2026: Mongolia".
export const pitchCopy = {
  meta: { title: `${APP_NAME}: pitch`, description: "Pitch deck: a social network for ID-verified people in Mongolia." },
  nav: {
    label: "Pitch deck",
    prev: "Previous slide",
    next: "Next slide",
    counter: (n: number, total: number) => `${n} / ${total}`,
    hint: "Use the arrow keys, space or swipe",
    serial: (n: number, total: number) => `No. ${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    slides: {
      title: "Title", problem: "Problem", solution: "Solution", audience: "Target audience", business: "Business model",
      "laws-support": "Laws that support us", "laws-risk": "Laws that constrain us", sources: "Sources", closing: "Closing",
    },
  },
  title: {
    wordmark: APP_NAME,
    tagline: "One real person. One account.",
    mn: "Нэг хүн, нэг бүртгэл",
    lead: "A Mongolian social network where every account belongs to an ID-verified person. Pseudonyms are fine; fakes are not.",
    stamp: "Баталгаажсан",
    stampSub: "verified",
    seal: "ID",
  },
  problem: {
    heading: "Nobody can tell who is real",
    stat: "2.70M",
    statLabel: "social media identities in Mongolia, 76.5% of the population (Oct 2025). DataReportal warns these may not be unique people.",
    items: [
      { title: "Fake and duplicate accounts", body: "Impersonators, sock puppets and bought followers look the same as real people." },
      { title: "Marketplace scams", body: "Group sellers take a transfer and vanish. A buyer has no way to check a phone number or a handle first." },
      { title: "Unsourced news", body: "Rumours travel faster than corrections, and nothing shows when a story was fixed." },
      { title: "Children next to strangers", body: "13 to 15 year olds share the same open space with adults they do not know." },
    ],
  },
  solution: {
    heading: "Verify once. Trust everything built on it.",
    core: "ID-verified person",
    coreNote: "Human review. ID images deleted at decision. Register number kept only as an HMAC.",
    modules: [
      { name: "Feed and DMs", mn: "Нүүр", body: "Chronological. Followed people first. No engagement ranking." },
      { name: "Market", mn: "Зах", body: "Public trust score 0 to 100 with the formula shown. Public Scam check of upheld reports." },
      { name: "News", mn: "Мэдээ", body: "Verified outlets, correction history, and context notes shown only when raters from both camps agree." },
      { name: "Teen space", mn: "Өсвөр", body: "Ages 13 to 15, isolated in the database, parent-linked, pre-moderated. No adult contact." },
      { name: "Privacy", mn: "Нууцлал", body: "Logged, versioned consents. Minimum data. Data export and account deletion." },
    ],
  },
  audience: {
    heading: "Who it is for",
    lead: "Mongolian speakers who already live online and pay the cost of not knowing who is real.",
    segments: [
      { who: "Everyday adults, 16+", why: "Want a feed of real people and DMs without fake accounts." },
      { who: "Online sellers and buyers", why: "Trade through social groups today. Need a trust score and a scam check before paying." },
      { who: "Small businesses", why: "A verified person can run up to 3 business pages with a public deal history." },
      { who: "Newsrooms and readers", why: "Outlets earn a verified badge; readers see corrections and bridged context notes." },
      { who: "Parents of 13 to 15 year olds", why: "A separate space they can link to, with friend and privacy controls but no access to private messages." },
    ],
    beachhead: "First market: Ulaanbaatar sellers and buyers, where scam losses make verification worth the effort.",
  },
  business: {
    heading: "Free for people. Paid by those who need trust at scale.",
    note: "Proposed model. The v1 build has no payments and no ads.",
    centre: "Verified people use it free",
    streams: [
      { name: "Business accounts", body: "Monthly plan for verified business pages: catalogue, deal history, team seats, trust badge." },
      { name: "Trust API", body: "Paid lookups for lenders, couriers and marketplaces: upheld scam reports and trust score only, with the person's consent." },
      { name: "Newsroom tools", body: "Verification stays free. Analytics and correction workflow are paid. Money never buys reach." },
      { name: "Promoted listings, later", body: "Labelled, inside Market only. Never in the feed, never political, never shown to teens." },
    ],
    guardrails: "No ad targeting on personal data. No engagement ranking. Teen space is never monetised.",
  },
  closing: {
    heading: "Real people, in one place, under Mongolian law.",
    asks: [
      "A data protection lawyer to review ID handling, consents and the Scam check.",
      "A Mongolian hosting partner for sensitive data.",
      "50 pilot sellers in Ulaanbaatar for the Market and trust score.",
    ],
    demo: "Class demo: 11 February 2027",
  },
  disclaimer: "Not legal advice. Plain-language summaries of public sources as of 7 December 2026. Article numbers appear only where a source confirmed them.",
} as const;
