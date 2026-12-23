// The dashboard on your other devices, through Tailscale's private network.
//
//   npm run tailscale            what is reachable right now
//   npm run tailscale phone      the private copy, for your OWN devices (port 8443)
//                                (says what to check first; "phone ready" does it)
//   npm run tailscale share      the shared copy, for family (port 443)
//   npm run tailscale off        stop both
//
// `npm run serve` must be running. Nothing here uses Funnel: that would put a
// page on the open internet.
import { spawnSync } from "child_process";
import fs from "fs";
import { loadConfig, loadEnv, statusOf, stop } from "./lib.mjs";

// The Mac app doesn't put `tailscale` on the PATH.
const PLACES = ["tailscale", "/Applications/Tailscale.app/Contents/MacOS/Tailscale", "/opt/homebrew/bin/tailscale", "/usr/local/bin/tailscale", "C:\\Program Files\\Tailscale\\tailscale.exe"];
const binary = process.env.TAILSCALE ?? PLACES.find((p) => (p === "tailscale" || fs.existsSync(p)) && !spawnSync(p, ["version"]).error);
if (!binary) stop("Tailscale isn't installed on this computer: https://tailscale.com/download");

const run = (...args) => {
  const result = spawnSync(binary, args, { encoding: "utf8" });
  return { ok: result.status === 0, text: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim() };
};
const PRIVATE = "http://127.0.0.1:3400";
const SHARED = "http://127.0.0.1:3500";
const POLICY = `  "grants": [
    { "src": ["autogroup:member"], "dst": ["*"], "ip": ["*"] },
    { "src": ["autogroup:shared"], "dst": ["*"], "ip": ["tcp:443"] }
  ]`;

function address() {
  const status = run("status", "--json");
  let self;
  try {
    self = JSON.parse(status.text);
  } catch {
    stop(`Tailscale didn't answer:\n${status.text}`);
  }
  if (self.BackendState !== "Running") stop("Tailscale is installed but not connected. Open it and sign in first.");
  return `https://${self.Self.DNSName.replace(/\.$/, "")}`;
}

function publish(port, target) {
  // Runs in the foreground the first time: Tailscale may print a link to
  // turn on HTTPS for your network, and waits for you to open it.
  const result = spawnSync(binary, ["serve", "--bg", `--https=${port}`, target], { stdio: "inherit" });
  if (result.status !== 0) stop("Tailscale refused. If it mentions HTTPS or MagicDNS, turn both on at https://login.tailscale.com/admin/dns");
}

/** Proof, not trust: port 3500 must really be the cut-down copy. */
async function checkShared() {
  if (!(await statusOf(`${SHARED}/`))) stop("The shared copy isn't running. Start it with npm run serve");
  const config = await loadConfig();
  const hidden = [...config.sections.filter((s) => !s.shared).map((s) => `/${s.key}`), "/settings"];
  const open = [];
  for (const page of hidden) if ((await statusOf(SHARED + page)) !== 404) open.push(page);
  if (open.length) stop(`STOP. Port 3500 answers on ${open.join(", ")}, which must not be shared. Nothing was published.`);
  const env = loadEnv();
  const code = env.SHARED_PASSCODE;
  if (!code) stop("Set SHARED_PASSCODE in .env.local first, then npm run serve:reload. Nothing was published.");
  if (Object.entries(env).some(([k, v]) => k.endsWith("_PASSCODE") && k !== "SHARED_PASSCODE" && v === code)) stop("SHARED_PASSCODE is the same as another passcode. Give it its own.");
  console.log(`checked: ${hidden.length} private pages are "not found" on the shared copy`);
}

const command = process.argv[2] ?? "status";
if (command === "phone") {
  if (process.argv[3] !== "ready") {
    console.log(`\nThis puts the PRIVATE copy on your Tailscale network. Tailscale's default rule
lets anyone you ever share this computer with open every port, this one too.
So first set the rules at https://login.tailscale.com/admin/acls to (instead
of the "allow everything" one):\n\n${POLICY}\n
"member" is you, "shared" is people you share with: they only get port 443,
the shared copy. Nothing is published yet. When the rules are saved:\n
  npm run tailscale phone ready\n`);
    process.exit(0);
  }
  if (!(await statusOf(`${PRIVATE}/`))) stop("The private copy isn't running. Start it with npm run serve");
  const url = address();
  publish(8443, PRIVATE);
  console.log(`\nOn your own phone, with Tailscale on and signed in to the same account:\n\n  ${url}:8443\n`);
} else if (command === "share") {
  await checkShared();
  const url = address();
  publish(443, SHARED);
  console.log(`\nThe shared copy is at:\n\n  ${url}\n
To let someone in:
1. https://login.tailscale.com/admin/acls - make sure the rules say (instead of
   the "allow everything" one):\n\n${POLICY}\n
2. https://login.tailscale.com/admin/machines - this computer > Share. Share the
   machine; don't invite them as a user, users count as you.
3. They install Tailscale, accept, and open the address. Give them the passcode
   some other way than the link.\n`);
} else if (command === "off") {
  for (const port of [443, 8443]) {
    const result = run("serve", `--https=${port}`, "off");
    console.log(result.ok ? `port ${port}: off` : `port ${port}: wasn't on`);
  }
} else if (command === "status") {
  const url = address();
  const serve = run("serve", "status").text;
  console.log(`This computer: ${url}\n\n${serve}\n`);
  for (const [name, target] of [["private", PRIVATE], ["shared", SHARED]]) console.log(`${name} copy: ${(await statusOf(`${target}/`)) ? "running" : "not running"} (${target})`);
  if (/funnel on/i.test(serve)) console.log("\nCareful: Funnel is ON. Whatever is listed under it is on the open internet.\nTurn it off with: tailscale funnel reset");
} else stop("Use: npm run tailscale [status | phone | phone ready | share | off]");
