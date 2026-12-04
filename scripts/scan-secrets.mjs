#!/usr/bin/env node
// Secret scan (AC-X-03). Fails when a tracked file, or any commit with --history, holds a
// service-role key, Supabase secret key, Resend key, private key, or a literal value for
// SUPABASE_SERVICE_ROLE_KEY, peppers, IP_HASH_SALT, CRON_SECRET, REAUTH_SECRET, RESEND_API_KEY or ADMIN_PASSWORD.
// .env.example must have no values. Never prints the matched value.
// Usage: node scripts/scan-secrets.mjs [rootDir] [--history]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const KEYS = "SUPABASE_SERVICE_ROLE_KEY|ID_HMAC_PEPPER|PHONE_HMAC_PEPPER|IP_HASH_SALT|CRON_SECRET|REAUTH_SECRET|RESEND_API_KEY|ADMIN_PASSWORD";
const RULES = [
  { name: "supabase-secret-key", re: /\bsb_secret_[A-Za-z0-9_-]{16,}/ },
  { name: "resend-api-key", re: /\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{12,}/ },
  { name: "private-key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "env-assignment", re: new RegExp(`^\\s*(?:export\\s+)?(?:${KEYS})\\s*=\\s*["']?[^\\s"'#]{6,}`) },
  { name: "literal-assignment", re: new RegExp(`\\b(?:${KEYS})["']?\\s*[:=]\\s*["'\`][^\\s"'\`]{12,}["'\`]`) },
];
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;
const ALLOW = "scan-secrets: allow";

function serviceRoleJwt(line) {
  for (const m of line.matchAll(JWT)) {
    try {
      if (JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")).role === "service_role") return true;
    } catch {
      // not a JWT payload
    }
  }
  return false;
}

/** Returns rule names that match one line. */
export function scanLine(line) {
  if (line.includes(ALLOW)) return [];
  const hits = RULES.filter((r) => r.re.test(line)).map((r) => r.name);
  if (serviceRoleJwt(line)) hits.push("service-role-jwt");
  return hits;
}

function scanText(text, where) {
  const out = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const rule of scanLine(line)) out.push(`${where}:${i + 1}: ${rule}`);
  });
  return out;
}

function envExample(root) {
  const file = join(root, ".env.example");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split(/\r?\n/).flatMap((line, i) =>
    /^\s*[A-Z0-9_]+\s*=\s*\S/.test(line) ? [`.env.example:${i + 1}: value-in-env-example`] : [],
  );
}

const git = (root, args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });

function trackedFiles(root) {
  return git(root, ["ls-files", "-z", "-co", "--exclude-standard"]).split("\0").filter(Boolean);
}

function scanTree(root) {
  return trackedFiles(root).flatMap((f) => {
    const full = join(root, f);
    if (!existsSync(full)) return [];
    const buf = readFileSync(full);
    if (buf.length > 2_000_000 || buf.includes(0)) return [];
    return scanText(buf.toString("utf8"), f);
  });
}

function scanHistory(root) {
  let commit = "";
  const out = [];
  for (const line of git(root, ["log", "-p", "--all", "--no-color", "--format=commit %H"]).split("\n")) {
    if (line.startsWith("commit ")) commit = line.slice(7, 19);
    else if (line.startsWith("+") && !line.startsWith("+++")) {
      for (const rule of scanLine(line.slice(1))) out.push(`history ${commit}: ${rule}`);
    }
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const root = args.find((a) => !a.startsWith("--")) ?? process.cwd();
  const findings = [...scanTree(root), ...envExample(root), ...(args.includes("--history") ? scanHistory(root) : [])];
  for (const f of [...new Set(findings)]) console.error(f);
  if (findings.length > 0) {
    console.error(`scan-secrets: ${findings.length} finding(s). Remove the value and rotate it.`);
    process.exit(1);
  }
  console.log("scan-secrets: no secrets found.");
}

if (import.meta.url === `file://${process.argv[1]}`) main();
