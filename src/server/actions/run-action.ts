import "server-only";
import type { z } from "zod";
import { logger } from "@/lib/logger";
import { fail, failFromError } from "@/server/http";
import { fieldsFrom } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";

// Shared body of the M2 Server Actions (spec 4.2, thin adapters): parse the input with Zod
// (FormData becomes a plain object), return VALIDATION with field errors, then run the
// service. Thrown errors become INTERNAL; only the error name is logged, never input.

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

export async function runAction<S extends z.ZodType, T>(
  name: string,
  schema: S,
  input: unknown,
  run: (data: z.output<S>) => Promise<ApiResult<T>>,
): Promise<ApiResult<T>> {
  try {
    const parsed = await schema.safeParseAsync(toObject(input));
    if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
    return await run(parsed.data);
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}
