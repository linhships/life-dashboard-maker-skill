// npm run backup - a copy of the dashboard and your data, somewhere else.
//
//   npm run backup              now
//   npm run backup -- --loop    now, then once a day for as long as it runs
//
// Set BACKUP_TO in .env.local: a folder on an external drive, or in iCloud
// Drive, Dropbox ... It keeps there:
//   history/   the whole git history in one file, whenever you committed
//   data/      your data folder
//   older/     what a changed file looked like before, by date
//
// It never deletes: a file you delete here stays in the backup. .env.local
// is left out on purpose - it holds passcodes. If it is ever lost, make new.
//
// Get the code back:  git clone history/<newest>.bundle life-dashboard
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { inRoot, loadEnv, ownDataDir, ROOT, sleep, stop } from "./lib.mjs";

const DAY = 24 * 3600 * 1000;
const stamp = () => new Date().toLocaleString("sv-SE").replace(" ", "-").replaceAll(":", "");
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const inside = (child, parent) => !path.relative(parent, child).startsWith("..") && !path.isAbsolute(path.relative(parent, child));

function target() {
  const to = loadEnv().BACKUP_TO?.replace(/^~(?=\/)/, os.homedir());
  if (!to) throw new Error("Set BACKUP_TO in .env.local: a folder on another drive or in a cloud folder.");
  const drive = to.match(/^\/Volumes\/[^/]+/)?.[0];
  // macOS can leave an empty folder behind where a drive used to be.
  if (drive && !(fs.existsSync(drive) && fs.statSync(drive).dev !== fs.statSync("/").dev)) throw new Error(`The drive isn't plugged in: ${drive}`);
  if (!fs.existsSync(to)) throw new Error(`This folder doesn't exist (create it first): ${to}`);
  const real = fs.realpathSync(to);
  for (const own of [ROOT, ownDataDir()]) if (fs.existsSync(own) && inside(real, fs.realpathSync(own))) throw new Error("BACKUP_TO is inside what is being backed up. Choose another place.");
  return real;
}

function backupHistory(to) {
  let heads;
  try {
    // Only when the dashboard is a repository of its own, not merely inside one.
    if (fs.realpathSync(git("rev-parse", "--show-toplevel").trim()) !== fs.realpathSync(ROOT)) throw new Error();
    heads = git("show-ref", "--heads", "--tags").trim();
  } catch {
    return console.log("history: no commits yet, so the code is NOT backed up (git add -A && git commit)");
  }
  const dir = path.join(to, "history");
  fs.mkdirSync(dir, { recursive: true });
  const last = fs.readdirSync(dir).filter((f) => /^dashboard-.*\.bundle$/.test(f)).sort().at(-1);
  const key = (text) => text.split("\n").filter((l) => / refs\/(heads|tags)\//.test(l)).sort().join("\n");
  if (last && key(git("bundle", "list-heads", path.join(dir, last))) === key(heads)) return console.log(`history: nothing committed since ${last}`);
  const name = `dashboard-${stamp()}.bundle`;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "dashboard-backup-"));
  try {
    const file = path.join(temp, name);
    git("bundle", "create", file, "HEAD", "--branches", "--tags");
    // A backup counts once it has been restored: clone it and count.
    git("clone", "-q", "--mirror", file, path.join(temp, "test"));
    const got = execFileSync("git", ["rev-list", "--all", "--count"], { cwd: path.join(temp, "test"), encoding: "utf8" }).trim();
    const want = git("rev-list", "--branches", "--tags", "HEAD", "--count").trim();
    if (got !== want) throw new Error(`the test restore gave ${got} of ${want} commits`);
    fs.copyFileSync(file, path.join(dir, `${name}.part`));
    fs.renameSync(path.join(dir, `${name}.part`), path.join(dir, name));
    console.log(`history: ${name}, test restore fine (${got} commits)`);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function backupData(to) {
  const from = ownDataDir();
  if (!fs.existsSync(from)) return console.log(`data: ${from} doesn't exist yet`);
  const older = path.join(to, "older", stamp());
  const count = { copied: 0, same: 0, failed: 0 };
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(from, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.name === ".DS_Store" || entry.name === "node_modules") continue;
      if (entry.isDirectory()) walk(rel);
      else if (entry.isFile()) copy(rel);
    }
  };
  const copy = (rel) => {
    const [source, dest] = [path.join(from, rel), path.join(to, "data", rel)];
    try {
      const a = fs.statSync(source);
      const b = fs.statSync(dest, { throwIfNoEntry: false });
      // 2 seconds: some drives keep no finer times.
      if (b && a.size === b.size && Math.abs(a.mtimeMs - b.mtimeMs) < 2000) return count.same++;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(source, `${dest}.part`);
      fs.utimesSync(`${dest}.part`, a.atime, a.mtime);
      if (b) {
        fs.mkdirSync(path.dirname(path.join(older, rel)), { recursive: true });
        fs.renameSync(dest, path.join(older, rel));
      }
      fs.renameSync(`${dest}.part`, dest);
      count.copied++;
    } catch (error) {
      count.failed++;
      console.error(`  couldn't copy ${rel}: ${error.message}`);
    }
  };
  walk("");
  console.log(`data: ${count.copied} copied, ${count.same} unchanged${count.failed ? `, ${count.failed} FAILED` : ""}`);
  if (count.failed) throw new Error("the copy is not complete");
}

function backup() {
  const to = target();
  backupHistory(to);
  backupData(to);
  console.log(`done ${new Date().toLocaleString("sv-SE")}: ${to}`);
}

if (!process.argv.includes("--loop")) {
  try {
    backup();
  } catch (error) {
    stop(`Backup FAILED: ${error.message}`);
  }
} else {
  // Looks every 10 minutes whether one is due, so a backup missed while the
  // computer slept or the drive was unplugged is made up for.
  fs.mkdirSync(inRoot("logs"), { recursive: true });
  const mark = inRoot("logs", "last-backup");
  let told = "";
  for (;;) {
    const last = fs.statSync(mark, { throwIfNoEntry: false })?.mtimeMs ?? 0;
    if (Date.now() - last > DAY) {
      try {
        backup();
        fs.writeFileSync(mark, "");
        told = "";
      } catch (error) {
        if (error.message !== told) console.error(`Backup FAILED, trying again every 10 minutes: ${error.message}`);
        told = error.message;
      }
    }
    await sleep(600_000);
  }
}
