// Small helpers the scripts share.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const inRoot = (...parts) => path.join(ROOT, ...parts);

/** dashboard.config.ts as a plain object. */
export async function loadConfig() {
  const ts = (await import("typescript")).default;
  const source = fs.readFileSync(inRoot("dashboard.config.ts"), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return (await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`)).default;
}

/** The settings in .env.local. Callers must never print a passcode. */
export function loadEnv() {
  const env = {};
  let text = "";
  try {
    text = fs.readFileSync(inRoot(".env.local"), "utf8");
  } catch {
    return env;
  }
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match) env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
}

/** Where the person's own files live, whichever way USE_SAMPLE_DATA stands. */
export const ownDataDir = (env = loadEnv()) => path.resolve(ROOT, env.DATA_DIR || "data");

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Status code of an address on this computer, or 0 if nothing answers. */
export async function statusOf(url, options) {
  try {
    return (await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000), ...options })).status;
  } catch {
    return 0;
  }
}

export function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}
