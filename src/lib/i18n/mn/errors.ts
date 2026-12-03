import type { ErrorCode } from "@/types/api";

// Mongolian message for every error code (spec overview 4.2).
export const errorMessages: Record<ErrorCode, string> = {
  VALIDATION: "Оруулсан мэдээллээ шалгана уу.",
  UNAUTHENTICATED: "Үргэлжлүүлэхийн тулд нэвтэрнэ үү.",
  FORBIDDEN: "Танд энэ үйлдлийг хийх эрх байхгүй.",
  NOT_FOUND: "Хайсан зүйл олдсонгүй.",
  CONFLICT: "Энэ үйлдэл аль хэдийн хийгдсэн байна.",
  RATE_LIMITED: "Хэт олон оролдлого хийлээ. Түр хүлээгээд дахин оролдоно уу.",
  NOT_VERIFIED: "Энэ үйлдлийг хийхийн тулд хувийн мэдээллээ баталгаажуулна уу.",
  AGE_RESTRICTED: "Насны хязгаарлалтаас шалтгаалан энэ боломжгүй.",
  SUSPENDED: "Таны бүртгэл түр хаагдсан байна.",
  MFA_REQUIRED: "Хоёр шатлалт баталгаажуулалтын кодоо оруулна уу.",
  INTERNAL: "Алдаа гарлаа. Дахин оролдоно уу.",
};

export function errorMessage(code: ErrorCode): string {
  return errorMessages[code];
}
