// npm run check runs this first. It finds the mistakes that TypeScript can't
// see and that cost the most time (or privacy) later.
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { builtinModules } from "module";
import ts from "typescript";
import { inRoot, loadConfig, ROOT } from "./lib.mjs";

const problems = [];
const config = await loadConfig();
if (fs.existsSync(inRoot("app/_section_"))) problems.push("the pages aren't in place yet: npm run setup");

// --- the config ---------------------------------------------------------
const RESERVED = new Set(["api", "settings", "icon.svg", "_next"]);
const keys = new Set();
const labels = new Map();
for (const s of config.sections) {
  const at = `dashboard.config.ts, section "${s.key}":`;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(s.key)) problems.push(`${at} the key becomes the address, so only small letters, digits and dashes`);
  if (RESERVED.has(s.key)) problems.push(`${at} this key is taken by the dashboard itself`);
  if (keys.has(s.key)) problems.push(`${at} used twice`);
  keys.add(s.key);
  const folder = path.normalize(s.folder ?? s.key);
  if (path.isAbsolute(folder) || folder.startsWith("..")) problems.push(`${at} folder must be inside the data folder`);
  if (s.lock && !/^[A-Z][A-Z0-9_]*_PASSCODE$/.test(s.lock)) problems.push(`${at} lock must be a name like MONEY_PASSCODE (never the passcode itself)`);
  if (s.lock === "SHARED_PASSCODE") problems.push(`${at} SHARED_PASSCODE is for the shared copy only`);
  if (s.lock && s.shared) problems.push(`${at} it is both locked and shared. On the shared copy everyone with SHARED_PASSCODE would see it: remove one of the two`);
  const page = ["page.tsx", "page.ts"].map((f) => inRoot("app", s.key, f)).find((f) => fs.existsSync(f));
  if (s.template === "custom" && !page) problems.push(`${at} template "custom" needs app/${s.key}/page.tsx`);
  if (s.template !== "custom" && page) problems.push(`${at} app/${s.key}/page.tsx replaces the "${s.template}" template - set template: "custom", or delete the file`);
  if (page && !fs.readFileSync(page, "utf8").includes("SectionFrame")) problems.push(`app/${s.key}/page.tsx doesn't use SectionFrame, so neither its lock nor the shared copy's applies`);
  labels.set(s.label, s.key);
}
const names = config.people.map((p) => p.name.toLowerCase());
if (new Set(names).size !== names.length) problems.push("dashboard.config.ts: two people with the same name");
if (names.includes("everyone")) problems.push(`dashboard.config.ts: "Everyone" is a column of its own, nobody can be called that`);
if (config.sections.length !== labels.size) problems.push("dashboard.config.ts: two sections with the same label");

// --- browser code that drags in server code -----------------------------
// A component marked "use client" that imports a VALUE from a module reading
// the disk pulls `fs` into the browser and the build fails with "Module not
// found". Types are fine: they vanish.
const BUILTIN = new Set([...builtinModules, "next/headers", "server-only", "sharp"]);
const files = ["app", "components", "lib"].flatMap((dir) =>
  fs.readdirSync(inRoot(dir), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => inRoot(dir, f))
);
const imports = (file) => {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue;
    if (!node.moduleSpecifier) continue;
    const clause = ts.isImportDeclaration(node) ? node.importClause : node;
    if (clause?.isTypeOnly) continue;
    const named = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
    const list = named && "elements" in named ? [...named.elements] : null;
    if (list?.length && !node.importClause?.name && list.every((e) => e.isTypeOnly)) continue;
    out.push(node.moduleSpecifier.text);
  }
  const first = source.statements[0];
  return { client: !!first && ts.isExpressionStatement(first) && first.expression.text === "use client", specs: out };
};
const resolve = (from, spec) => {
  const base = spec.startsWith("@/") ? inRoot(spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
  return base && [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
};
for (const file of files.filter((f) => imports(f).client)) {
  const seen = new Set([file]);
  const queue = [[file]];
  while (queue.length) {
    const trail = queue.shift();
    for (const spec of imports(trail.at(-1)).specs) {
      if (BUILTIN.has(spec.replace(/^node:/, ""))) {
        problems.push(`${[...trail.map((f) => path.relative(ROOT, f)), spec].join(" -> ")}\n    browser code can't use this. Import only types from there, or move the shared bit to a file without it`);
        queue.length = 0;
        break;
      }
      const next = resolve(trail.at(-1), spec);
      if (next === inRoot("dashboard.config.ts")) {
        problems.push(`${trail.map((f) => path.relative(ROOT, f)).join(" -> ")} -> dashboard.config.ts\n    this puts every section's and person's name into scripts the shared copy serves to anyone. Pass what it needs as props`);
        queue.length = 0;
        break;
      }
      if (next && !seen.has(next)) {
        seen.add(next);
        queue.push([...trail, next]);
      }
    }
  }
}

// --- private files that got into git ------------------------------------
try {
  const tracked = execFileSync("git", ["ls-files", "--", ".env*", "data", ".session-secret", "logs"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  if (tracked) problems.push(`git is keeping private files: ${tracked.split("\n").slice(0, 5).join(", ")}\n    git rm --cached <file>, and check .gitignore`);
} catch {
  // No git here: nothing to check.
}

if (problems.length) {
  console.error(`\n${problems.map((p) => `✗ ${p}`).join("\n")}\n`);
  process.exit(1);
}
console.log("✓ config, browser code and git look fine");
