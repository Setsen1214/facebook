import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// RLS tests run against the local Supabase stack (`supabase start`).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/rls/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
