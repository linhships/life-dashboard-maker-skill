import crypto from "crypto";
import fs from "fs";
import path from "path";

// Passcode locks. A gate is a cookie name plus the .env.local variable with
// its passcode. The cookie holds an expiry time and a signature over it, made
// with a secret that never leaves this computer - so it can't be forged, and
// it stops working by itself after 15 minutes without activity.
//
// Fail closed: a gate whose passcode is missing, or repeats another one,
// lets nobody in. A forgotten setting must never mean "open".

export interface Gate {
  id: string;
  envVar: string;
  label: string;
}

export const SESSION_SECONDS = 15 * 60;
const SECRET_FILE = path.join(/* turbopackIgnore: true */ process.cwd(), ".session-secret");

let secret: string | null = null;
function sessionSecret(): string {
  if (secret) return secret;
  try {
    secret = fs.readFileSync(SECRET_FILE, "utf8").trim() || null;
  } catch {
    // Not made yet.
  }
  if (!secret) {
    const fresh = crypto.randomBytes(32).toString("hex");
    try {
      fs.writeFileSync(SECRET_FILE, fresh, { mode: 0o600, flag: "wx" });
      secret = fresh;
    } catch {
      // The other server wrote it a moment ago: use the same one.
      secret = fs.readFileSync(SECRET_FILE, "utf8").trim();
    }
  }
  return secret;
}

export const cookieName = (gate: Gate) => `dashboard_${gate.id.replace(/[^a-z0-9]/gi, "_")}`;

function passcode(gate: Gate): string | null {
  const own = process.env[gate.envVar]?.trim();
  if (!own) return null;
  const repeated = Object.entries(process.env).some(
    ([name, value]) => name.endsWith("_PASSCODE") && name !== gate.envVar && value?.trim() === own
  );
  return repeated ? null : own;
}

/** Why a gate can't be opened at all, for the lock screen. */
export function gateProblem(gate: Gate): string | null {
  if (!process.env[gate.envVar]?.trim()) return `Set ${gate.envVar} in .env.local, then restart.`;
  if (!passcode(gate)) return `${gate.envVar} is the same as another passcode. Give it one of its own.`;
  return null;
}

function same(a: string, b: string): boolean {
  const x = crypto.createHash("sha256").update(a).digest();
  const y = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(x, y);
}

const sign = (gate: Gate, code: string, expires: number) =>
  crypto.createHmac("sha256", sessionSecret()).update(`${gate.id}|${code}|${expires}`).digest("hex");

export function issueToken(gate: Gate): string | null {
  const code = passcode(gate);
  if (!code) return null;
  const expires = Date.now() + SESSION_SECONDS * 1000;
  return `${expires}.${sign(gate, code, expires)}`;
}

export function tokenValid(gate: Gate, token: string | undefined): boolean {
  const code = passcode(gate);
  const match = /^(\d{13})\.([0-9a-f]{64})$/.exec(token ?? "");
  if (!code || !match) return false;
  const expires = Number(match[1]);
  return expires > Date.now() && same(match[2], sign(gate, code, expires));
}

export function passcodeCorrect(gate: Gate, attempt: string): boolean {
  const code = passcode(gate);
  return code !== null && same(attempt, code);
}
