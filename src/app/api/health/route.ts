import { ok, toResponse } from "@/server/http";

export function GET() {
  return toResponse(ok({ status: "up", time: new Date().toISOString() }));
}
