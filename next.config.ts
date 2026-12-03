import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// Pin the project root: a stray lockfile in a parent folder must not be taken as the
// workspace root (output tracing and Turbopack, see next-config-js/output and turbopack docs).
const projectRoot = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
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
