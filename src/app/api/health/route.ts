import { ok } from "@/server/http";

export function GET() {
  return ok({ status: "up", time: new Date().toISOString() });
}
