import { NextResponse, type NextRequest } from "next/server";
import { gateById } from "@/lib/access";
import { cookieName, issueToken, passcodeCorrect, SESSION_SECONDS, tokenValid, type Gate } from "@/lib/gates";

// Unlocking. Ten wrong tries in a quarter of an hour, counted across
// everyone, pause that gate - otherwise a short code could simply be guessed.
const MAX_WRONG = 10;
const WINDOW_MS = 15 * 60 * 1000;
const wrong = new Map<string, number[]>();

type Context = { params: Promise<{ gate: string }> };

function unlocked(request: NextRequest, gate: Gate, token: string) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookieName(gate), token, {
    httpOnly: true,
    sameSite: "lax",
    // Over Tailscale the page is https although this server speaks http.
    secure: request.headers.get("x-forwarded-proto") === "https",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
  return response;
}

// POST { passcode }: unlock.
export async function POST(request: NextRequest, { params }: Context) {
  const gate = gateById((await params).gate);
  if (!gate) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const now = Date.now();
  const recent = (wrong.get(gate.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_WRONG) {
    const minutes = Math.ceil((WINDOW_MS - (now - recent[0])) / 60000);
    return NextResponse.json({ error: `Too many wrong tries. Try again in ${minutes} min.` }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { passcode?: unknown } | null;
  const attempt = body?.passcode;
  const token = typeof attempt === "string" && passcodeCorrect(gate, attempt) ? issueToken(gate) : null;
  if (!token) {
    wrong.set(gate.id, [...recent, now]);
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }
  return unlocked(request, gate, token);
}

// PUT: "still here" - moves the 15 minutes along while the page is in use.
export async function PUT(request: NextRequest, { params }: Context) {
  const gate = gateById((await params).gate);
  if (!gate) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const token = tokenValid(gate, request.cookies.get(cookieName(gate))?.value) ? issueToken(gate) : null;
  return token ? unlocked(request, gate, token) : NextResponse.json({ ok: false }, { status: 401 });
}
