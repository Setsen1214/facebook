// Admin area copy (spec features M1 admin basics, AC-M1-14, AC-M1-18, AC-M1-42).
export const adminCopy = {
  loginTitle: "Удирдлагын нэвтрэлт",
  loginSubmit: "Нэвтрэх",
  expired: "8 цаг идэвхгүй байсан тул удирдлагын нэвтрэлт дууслаа. Дахин нэвтэрнэ үү.",
  forbiddenTitle: "Хандах эрхгүй",
  forbiddenBody: "Энэ хуудсыг үзэх эрх танд байхгүй байна.",
  toHome: "Нүүр хуудас руу буцах",
  shellTitle: "Удирдлага",
  navLabel: "Удирдлагын цэс",
  nav: {
    home: "Хянах самбар", verification: "Баталгаажуулалт", reports: "Мэдээллүүд", users: "Хэрэглэгчид",
    categories: "Ангилал", sources: "Эх сурвалж", audit: "Аудитын бүртгэл", scam: "Луйврын гомдол", outlets: "Хэвлэл", teen: "Өсвөрийн орон зай",
  },
  logout: "Гарах",
  dashboardTitle: "Хянах самбар",
  dashboardBody: "Дэлгэрэнгүй үзүүлэлтүүд дараагийн шатанд нэмэгдэнэ.",
  roleLabel: { moderator: "Модератор", admin: "Админ" },
} as const;

export const auditCopy = {
  title: "Аудитын бүртгэл",
  caption: "Удирдлагын үйлдлүүд, шинэ нь эхэндээ",
  columns: { time: "Огноо", actor: "Гүйцэтгэгч", action: "Үйлдэл", target: "Объект", details: "Дэлгэрэнгүй" },
  empty: "Бүртгэл алга.",
  next: "Дараагийн хуудас",
  first: "Эхний хуудас",
  system: "Систем",
} as const;
