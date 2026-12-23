// npm run setup - once, after npm install. Safe to run again: it never
// overwrites a setting, and it never asks for or writes a passcode.
import { execFileSync } from "child_process";
import fs from "fs";
import { inRoot, ROOT, stop } from "./lib.mjs";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 9)) stop(`Node ${process.versions.node} is too old. Install the current LTS from https://nodejs.org`);

// Next.js wants [square brackets] in these folder names, but a skill's files
// can't have them, so they travel under another name.
for (const [from, to] of [
  ["app/_section_", "app/[section]"],
  ["app/api/auth/_gate_", "app/api/auth/[gate]"],
  ["app/api/media/_section_", "app/api/media/[section]"],
]) {
  if (!fs.existsSync(inRoot(from))) continue;
  fs.renameSync(inRoot(from), inRoot(to));
  console.log(`renamed  ${from} -> ${to}`);
}

function copyOnce(from, to, mode) {
  if (fs.existsSync(inRoot(to))) return console.log(`kept     ${to}`);
  fs.copyFileSync(inRoot(from), inRoot(to));
  if (mode) fs.chmodSync(inRoot(to), mode);
  console.log(`created  ${to}`);
}
copyOnce("gitignore.txt", ".gitignore");
copyOnce("env.example.txt", ".env.local", 0o600);

await import("./make-sample.mjs");

const quietly = (command, args) => {
  try {
    execFileSync(command, args, { cwd: ROOT, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
// Next.js reports anonymous usage by default; a private dashboard needn't.
quietly(process.execPath, [inRoot("node_modules/next/dist/bin/next"), "telemetry", "disable"]);
// A local history to go back to. No remote: nothing leaves this computer.
if (!quietly("git", ["rev-parse", "--is-inside-work-tree"]) && quietly("git", ["init", "-b", "main"])) console.log("created  a local git history (nothing is uploaded)");

console.log("\nReady. Start it with:  npm run dev\nThen open:             http://localhost:3000\n");
