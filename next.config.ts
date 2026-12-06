import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Pin the project root: a stray lockfile in a parent folder must not be taken as the
// workspace root (output tracing and Turbopack, see next-config-js/output and turbopack docs).
const projectRoot = fileURLToPath(new URL(".", import.meta.url));

// Static security headers on every response (spec 6.3 Headers, AC-M6-10). The CSP itself
// carries a per-request nonce, so it is set in src/proxy.ts.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  turbopack: { root: projectRoot },
  experimental: {
    serverActions: {
      // One compressed image (max 1.5 MB) per Server Action call; see spec R18.
      bodySizeLimit: "4mb",
      // Extra trusted hosts only. Same-origin requests need no entry.
      // TODO(BLOCKER-A): add the production host once the domain is decided.
      allowedOrigins: ["localhost:3000"],
    },
  },
};

export default nextConfig;
