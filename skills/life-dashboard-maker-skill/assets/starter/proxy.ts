import { NextResponse, type NextRequest } from "next/server";
import dashboard from "@/dashboard.config";

// The fence around the shared copy (SHARED_ONLY=1): a short list of exact
// addresses, everything else is "not found" before any page or file is
// touched. The private copy passes straight through. This is the second
// check, not the only one: pages ask lib/access.ts themselves.
const shared = dashboard.sections.filter((s) => s.shared).map((s) => s.key);
const ALLOWED = new Set([
  "/",
  "/icon.svg",
  "/api/auth/shared",
  ...shared.map((key) => `/${key}`),
  ...shared.map((key) => `/api/media/${key}`),
]);

export function proxy(request: NextRequest) {
  if (process.env.SHARED_ONLY !== "1") return NextResponse.next();
  if (!ALLOWED.has(request.nextUrl.pathname)) return new NextResponse("Not found", { status: 404 });
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

// Everything but the compiled scripts and styles, which hold no data.
export const config = { matcher: ["/((?!_next/static).*)"] };
