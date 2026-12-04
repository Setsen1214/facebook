import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint({ cwd: process.cwd() });

async function rules(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => m.ruleId ?? "parse-error");
}

const IMPORT_SERVICE = 'import { x } from "@/server/db/service-client";\nexport const y = x;\n';

// The first ESLint run loads the full config (several seconds under a busy parallel run).
describe("lint rules (AC-M0-09, AC-M0-10)", { timeout: 30_000 }, () => {
  it("rejects console.log in src/", async () => {
    expect(await rules('console.log("x");\n', "src/lib/sample.ts")).toContain("no-console");
  });

  it("rejects service-client imports outside the whitelist", async () => {
    for (const file of ["src/server/services/posts.service.ts", "src/server/services/growth.service.ts", "src/app/page.tsx"]) {
      expect(await rules(IMPORT_SERVICE, file)).toContain("no-restricted-imports");
    }
  });

  it("allows service-client imports in whitelisted files", async () => {
    for (const file of [
      "src/server/services/admin-users.service.ts",
      "src/server/services/cron-purge.service.ts",
      "src/server/services/rate-limit.service.ts",
      "src/server/services/growth-anon.service.ts",
      "supabase/seed/create-admin.ts",
    ]) {
      expect(await rules(IMPORT_SERVICE, file)).not.toContain("no-restricted-imports");
    }
  });

  it("rejects process.env outside src/config/env.ts", async () => {
    const code = "export const a = process.env.X;\n";
    expect(await rules(code, "src/lib/sample.ts")).toContain("no-restricted-syntax");
    expect(await rules(code, "src/config/env.ts")).not.toContain("no-restricted-syntax");
  });
});
