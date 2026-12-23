// npm run serve - the fast, built version, kept running.
//
//   private copy   http://127.0.0.1:3400   everything (for you)
//   shared copy    http://127.0.0.1:3500   only what dashboard.config.ts shares
//
// It rebuilds when the CODE changed (looked at every 10 minutes), restarts a
// server that died, and stops both on Ctrl-C. New data needs none of this:
// pages read your files afresh every time.
//
//   npm run serve:reload     from another tab: rebuild right now
//   EVERY=60 npm run serve   look every 60 seconds instead
//   ONLY=private | shared    just one of the two
//
// One script for both copies because they run from the same build: two would
// each pull it out from under the other.
import { execFileSync, spawn } from "child_process";
import fs from "fs";
import net from "net";
import path from "path";
import { inRoot, ROOT, sleep, stop } from "./lib.mjs";

const NEXT = inRoot("node_modules/next/dist/bin/next");
const LOGS = inRoot("logs");
const STATE = path.join(LOGS, "serve.json");
const RELOAD = path.join(LOGS, "serve.reload");
const EVERY = Math.max(5, Number(process.env.EVERY) || 600);
// 127.0.0.1 only: not reachable from the Wi-Fi, nor from the tailnet except
// through `tailscale serve`. With 0.0.0.0, anyone your computer is shared
// with could open the private copy by its port number.
const HOST = "127.0.0.1";
const copies = [
  { name: "private", port: 3400 },
  { name: "shared", port: 3500, env: { SHARED_ONLY: "1" } },
].filter((c) => !process.env.ONLY || c.name === process.env.ONLY);
const WATCH = ["app", "components", "lib", "public", "proxy.ts", "dashboard.config.ts", "next.config.ts", "postcss.config.mjs", "tsconfig.json", "package-lock.json", ".env.local"];

fs.mkdirSync(LOGS, { recursive: true });
if (process.argv.includes("--reload")) {
  if (!running(readState()?.pid, "serve.mjs")) stop("Nothing to reload: start it with npm run serve");
  fs.writeFileSync(RELOAD, "");
  console.log("Asked it to rebuild. That takes about a minute.");
  process.exit(0);
}
if (copies.length === 0) stop("ONLY must be private or shared");

const log = (text) => {
  const line = `${new Date().toLocaleString("sv-SE")}  ${text}`;
  console.log(line);
  fs.appendFileSync(path.join(LOGS, "serve.log"), `${line}\n`);
};

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE, "utf8"));
  } catch {
    return null;
  }
}

/** Is that process still there, and still the program we think it is? */
function running(pid, name) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    if (process.platform === "win32") return true;
    return execFileSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf8" }).includes(name);
  } catch {
    return false;
  }
}

async function end(pid, name) {
  if (!running(pid, name)) return;
  process.kill(pid, "SIGTERM");
  for (let i = 0; i < 40 && running(pid, name); i++) await sleep(250);
  if (running(pid, name)) process.kill(pid, "SIGKILL");
}

/** An earlier run, or servers it left behind, make way for this one. */
async function takeOver() {
  const old = readState();
  if (!old) return;
  if (running(old.pid, "serve.mjs")) console.log("Stopping the one that is already running...");
  await end(old.pid, "serve.mjs");
  for (const pid of old.servers ?? []) await end(pid, "next");
}

const portFree = (port) =>
  new Promise((resolve) => {
    const test = net.createServer();
    test.once("error", () => resolve(false));
    test.listen(port, HOST, () => test.close(() => resolve(true)));
  });

const saveState = () => fs.writeFileSync(STATE, JSON.stringify({ pid: process.pid, servers: copies.map((c) => c.process?.pid).filter(Boolean) }));

function start(copy) {
  const out = fs.openSync(path.join(LOGS, `${copy.name}.log`), "a");
  const env = { ...process.env, ...copy.env };
  if (!copy.env) delete env.SHARED_ONLY;
  const child = spawn(process.execPath, [NEXT, "start", "-H", HOST, "-p", String(copy.port)], { cwd: ROOT, env, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  copy.process = child;
  copy.started = Date.now();
  child.on("exit", () => copy.process === child && (copy.process = null));
  saveState();
  log(`${copy.name} copy on http://${HOST}:${copy.port}`);
}

async function stopAll() {
  await Promise.all(
    copies.map(async (copy) => {
      const child = copy.process;
      copy.process = null;
      if (!child || child.exitCode !== null) return;
      const gone = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      await Promise.race([gone, sleep(5000).then(() => child.kill("SIGKILL"))]);
    })
  );
}

function newest(target) {
  const stat = fs.statSync(target, { throwIfNoEntry: false });
  if (!stat) return 0;
  // A folder's own time changes when a file is added or deleted.
  return stat.isDirectory() ? Math.max(stat.mtimeMs, ...fs.readdirSync(target).map((f) => newest(path.join(target, f)))) : stat.mtimeMs;
}
const codeTime = () => Math.max(...WATCH.map((f) => newest(inRoot(f))));

const BUILD = inRoot(".next");
const PREVIOUS = inRoot(".next", "cache", "previous-build");
const isOutput = (name) => name !== "cache" && name !== "dev"; // dev/ belongs to npm run dev
function copyBuild(from, to) {
  for (const name of fs.readdirSync(from).filter(isOutput)) fs.cpSync(path.join(from, name), path.join(to, name), { recursive: true });
}

async function build() {
  await stopAll();
  const working = fs.existsSync(path.join(BUILD, "BUILD_ID"));
  if (working) {
    fs.rmSync(PREVIOUS, { recursive: true, force: true });
    fs.mkdirSync(PREVIOUS, { recursive: true });
    copyBuild(BUILD, PREVIOUS);
  }
  log("building...");
  const out = fs.openSync(path.join(LOGS, "build.log"), "w");
  const env = { ...process.env, SHARED_ONLY: "" };
  const child = spawn(process.execPath, [NEXT, "build"], { cwd: ROOT, env, stdio: ["ignore", out, out] });
  const code = await new Promise((resolve) => child.on("exit", resolve));
  fs.closeSync(out);
  if (code === 0) {
    log("build ok");
    return true;
  }
  log("BUILD FAILED - see logs/build.log");
  if (!fs.existsSync(path.join(PREVIOUS, "BUILD_ID"))) return false;
  for (const name of fs.readdirSync(BUILD).filter(isOutput)) fs.rmSync(path.join(BUILD, name), { recursive: true, force: true });
  copyBuild(PREVIOUS, BUILD);
  log("carrying on with the previous build; saving a fix triggers the next try");
  return true;
}

let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await stopAll();
  if (readState()?.pid === process.pid) fs.rmSync(STATE, { force: true });
  process.exit(0);
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, close);

await takeOver();
for (const { port } of copies) if (!(await portFree(port))) stop(`Something else is using port ${port}. Close it first.`);
fs.rmSync(RELOAD, { force: true });
saveState();

const buildId = path.join(BUILD, "BUILD_ID");
let builtFrom = fs.existsSync(buildId) ? fs.statSync(buildId).mtimeMs : 0;
log(`looking for changed code every ${EVERY}s; Ctrl-C stops it`);
for (;;) {
  const changed = codeTime();
  const asked = fs.existsSync(RELOAD);
  if (asked || changed > builtFrom) {
    fs.rmSync(RELOAD, { force: true });
    if (!(await build()) && !closing) stop("Nothing to run yet. Fix the build and start again.");
    builtFrom = changed > builtFrom ? changed : builtFrom;
  }
  for (let waited = 0; waited < EVERY && !fs.existsSync(RELOAD); waited += 5) {
    for (const copy of copies) if (!closing && !copy.process) start(copy);
    await sleep(5000);
  }
}
