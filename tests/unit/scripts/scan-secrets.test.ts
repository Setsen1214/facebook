import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = join(process.cwd(), "scripts", "scan-secrets.mjs");
const dirs: string[] = [];

// Fake secrets are assembled at runtime so this file never matches the scanner itself.
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (role: string) => [b64({ alg: "HS256", typ: "JWT" }), b64({ role, iss: "x" }), "c2lnbmF0dXJlLXNpZw"].join(".");
const FAKE = {
  serviceJwt: jwt("service_role"),
  anonJwt: jwt("anon"),
  sbSecret: ["sb", "secret", "AbCdEfGhIjKlMnOpQrSt"].join("_"),
  pepper: ["ID_HMAC_PEPPER", "=", "9f8e7d6c5b4a39281706"].join(""),
  adminPw: ["ADMIN_PASSWORD", ': "', "Very-Long-Secret-Pw1", '"'].join(""),
};

const sh = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "ignore" });

function repo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "scan-secrets-"));
  dirs.push(root);
  sh(root, "init", "-q");
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

function commitAll(root: string, msg: string) {
  sh(root, "add", "-A");
  sh(root, "-c", "user.email=t@example.test", "-c", "user.name=t", "commit", "-q", "-m", msg);
}

const run = (root: string, ...flags: string[]) =>
  spawnSync(process.execPath, [SCRIPT, root, ...flags], { encoding: "utf8" });

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("scan-secrets (AC-X-03)", () => {
  it("passes a clean tree with an empty .env.example", () => {
    const root = repo({ ".env.example": "ID_HMAC_PEPPER=\nCRON_SECRET=\n", "src/a.ts": `const anon = "${FAKE.anonJwt}";\n` });
    const res = run(root);
    expect(res.status).toBe(0);
  });

  it.each([
    ["service-role-jwt", `export const k = "${FAKE.serviceJwt}";\n`],
    ["supabase-secret-key", `key: ${FAKE.sbSecret}\n`],
    ["env-assignment", `${FAKE.pepper}\n`],
    ["literal-assignment", `const c = { ${FAKE.adminPw} };\n`],
  ])("fails on %s without printing the value", (rule, body) => {
    const res = run(repo({ "src/leak.ts": body }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(`src/leak.ts:1: ${rule}`);
    expect(res.stderr).not.toContain("9f8e7d6c5b4a39281706");
  });

  it("fails when .env.example has a value", () => {
    const res = run(repo({ ".env.example": "SITE_URL=\nCRON_SECRET=abc\n" }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(".env.example:2: value-in-env-example");
  });

  it("ignores gitignored files such as .env.local", () => {
    const root = repo({ ".gitignore": ".env*\n!.env.example\n", ".env.local": `${FAKE.pepper}\n` });
    expect(run(root).status).toBe(0);
  });

  it("finds a secret removed from the tree but still in history", () => {
    const root = repo({ "src/leak.ts": `${FAKE.pepper}\n` });
    commitAll(root, "leak");
    writeFileSync(join(root, "src/leak.ts"), "export {};\n");
    commitAll(root, "remove");
    expect(run(root).status).toBe(0);
    const res = run(root, "--history");
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/history [0-9a-f]{12}: env-assignment/);
  });

  it("passes on this repository, history included", () => {
    expect(run(process.cwd(), "--history").status).toBe(0);
  });
});
