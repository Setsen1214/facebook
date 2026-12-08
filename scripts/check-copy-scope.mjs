#!/usr/bin/env node
// Fails when copy from src/lib/i18n/copy/* is read to a string at module load time. Copy objects
// pick the active locale on every property read (src/lib/i18n/localize.ts), so a module-level
// `const LINKS = [{ label: fooCopy.bar }]` would freeze one language. Holding a nested copy
// object (`const c = fooCopy.section`) is fine; reading leaves must happen inside a function.
// Usage: node scripts/check-copy-scope.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(e.name) && !p.includes(join("lib", "i18n"))) out.push(p);
  }
  return out;
}

const isFn = (n) => ts.isFunctionLike(n) || ts.isClassLike(n);
const problems = [];

for (const file of walk(SRC)) {
  const text = readFileSync(file, "utf8");
  if (!text.includes("@/lib/i18n/copy/")) continue;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const copyNames = new Set();
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && st.moduleSpecifier.text.startsWith("@/lib/i18n/copy/")) {
      for (const el of st.importClause?.namedBindings?.elements ?? []) copyNames.add(el.name.text);
    }
  }
  // Locals that alias a copy object at module level (const c = fooCopy.section) are copy too.
  const aliases = new Set(copyNames);
  const rootOf = (n) => { while (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) n = n.expression; return n; };
  const visit = (node, top) => {
    if (isFn(node)) return; // reads inside functions resolve at call time
    if ((ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) && top) {
      const root = rootOf(node);
      if (ts.isIdentifier(root) && aliases.has(root.text)) {
        const parent = node.parent;
        const isChain = ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent);
        const aliasDecl = ts.isVariableDeclaration(parent) && parent.initializer === node;
        // Keys are the same in every locale.
        const keysOnly = ts.isCallExpression(parent) && parent.expression.getText() === "Object.keys";
        if (keysOnly) return;
        if (!isChain && !aliasDecl) {
          const { line } = sf.getLineAndCharacterOfPosition(node.getStart());
          problems.push(`${relative(ROOT, file)}:${line + 1}  ${node.getText().slice(0, 60)}`);
        } else if (aliasDecl && ts.isIdentifier(parent.name)) aliases.add(parent.name.text);
        return;
      }
    }
    ts.forEachChild(node, (c) => visit(c, top));
  };
  for (const st of sf.statements) if (!ts.isImportDeclaration(st)) visit(st, true);
}

if (problems.length) {
  console.error(`check-copy-scope: ${problems.length} module-level copy read(s); move them into a function:`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log("check-copy-scope: OK");
