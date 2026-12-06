import { APP_NAME } from "@/config/site";

// Parent-link email (spec features M5 inviteParent, AC-M5-05). Plain text only.
export const teenMail = {
  subject: `${APP_NAME}: хүүхдийнхээ бүртгэлийг батлах хүсэлт`,
  body: (displayName: string, link: string) =>
    [
      "Сайн байна уу,",
      "",
      `${APP_NAME}-ийн өсвөрийн орон зайд "${displayName}" нэртэй хэрэглэгч таныг эцэг эх эсвэл асран хамгаалагчаар нэмэх хүсэлт илгээлээ.`,
      "Батлахын тулд баталгаажсан, 18-аас дээш насны бүртгэлээрээ нэвтэрч доорх холбоосыг нээнэ үү:",
      link,
      "",
      "Холбоос 7 хоногийн дотор, зөвхөн нэг удаа ажиллана. Хэрэв та энэ хүнийг танихгүй бол энэ имэйлийг үл тоомсорлоно уу.",
    ].join("\n"),
} as const;
