import { APP_NAME } from "@/config/site";

export type Bot = { handle: string; name: string; text: string; tag: string; meta: string };

// Battle-theme copy for the pitch deck (/pitch): the devils (invented bot accounts) and our
// champion. The dramas and the state's position live in pitch-dramas.ts.
export const pitchBattleCopy = {
  bots: {
    label: "Hell's recruits",
    note: "Illustrative. Invented accounts drawn from common patterns; not real profiles.",
    items: [
      { name: "Шуурхай Мэдээ 24/7", handle: "shuurkhai_medee_2471", text: "ЯАРАЛТАЙ!!! Засгийн газар маргааш бүх дансыг хаана гэнэ. Түгээгээрэй!!!",
        tag: "Fake news page", meta: "created 3 days ago · 48K followers, 12 real" },
      { name: "Хурдан Зээл Тусламж", handle: "user84721093", text: "Би ч гэсэн итгэхгүй байсан ч энэ зээл үнэхээр 5 минутад орж ирлээ 😍 линк коммент дээр",
        tag: "Loan scam", meta: "stolen photo · posts 140 times a day" },
      { name: "iPhone 17 хямд UB", handle: "iphone17_hymd_ub", text: "Урьдчилгаа 50% шилжүүлээд маргааш хүргэнэ. Дугаар: 99••••••",
        tag: "Market scammer", meta: "renamed 6 times · 0 completed deals" },
      { name: "Patriot_Mongol_01", handle: "patriot_mongol_01", text: "Энэ сэтгүүлч бол харийн тагнуул. Бүгдээрээ репорт хийцгээе!!!",
        tag: "Troll farm", meta: "one of 300 accounts posting the same text" },
    ] satisfies readonly Bot[],
  },
  champion: {
    eyebrow: "Our champion",
    heading: "A voice of truth stands with us",
    name: "Amaraa",
    role: "Host of Amaraa's Weekly Show",
    body: `A TV host who speaks up for the truth, and has agreed to stand with ${APP_NAME}. On a network of verified people, a voice like his reaches real readers instead of bot swarms.`,
    alt: "Amaraa at the desk of Amaraa's Weekly Show",
    credit: "Photo: Amaraa's Weekly Show, used with permission.",
    pledges: [
      "Bots get no voice: one ID-verified person, one account.",
      "Corrections stay attached to the story they fix.",
      "Context notes appear only when raters from both camps agree.",
    ],
  },
} as const;
