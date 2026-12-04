import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Service-role client is allowed only in these files (spec overview 4.3).
const SERVICE_CLIENT_WHITELIST = [
  "src/server/db/service-client.ts",
  "src/server/services/admin-*",
  "src/server/services/cron-*",
  "src/server/services/rate-limit.service.ts",
  // Anonymous growth writes (spec data 3: waitlist insert and record_source_visit "via service client").
  "src/server/services/growth-anon.service.ts",
  "supabase/seed/**",
];

const serviceClientRule = {
  patterns: [
    {
      group: ["@/server/db/service-client", "**/server/db/service-client", "./service-client"],
      message: "service-client is whitelisted only (spec 4.3). Use server-client.",
    },
  ],
};

const processEnvRule = {
  selector: "MemberExpression[object.name='process'][property.name='env']",
  message: "Read env vars only in src/config/env.ts.",
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-console": "error",
      "no-restricted-syntax": ["error", processEnvRule],
    },
  },
  { files: ["src/config/env.ts"], rules: { "no-restricted-syntax": "off" } },
  {
    files: ["**/*.{ts,tsx,mjs}"],
    ignores: SERVICE_CLIENT_WHITELIST,
    rules: { "no-restricted-imports": ["error", serviceClientRule] },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "src/types/database.types.ts",
  ]),
]);
