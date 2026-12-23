import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import config from "@/dashboard.config";
import { IS_SAMPLE } from "@/lib/dataDir";
import { cookieName, tokenValid, type Gate } from "@/lib/gates";
import type { NavItem, Section } from "@/lib/types";

// Who may see what. The same build runs as one of two copies:
//
//   private  (npm run dev, port 3400)      every section; those with a `lock`
//                                          ask for their passcode
//   shared   (SHARED_ONLY=1, port 3500)    only sections marked `shared`, all
//                                          behind SHARED_PASSCODE
//
// Pages and photo routes ask here before reading any file. On the shared
// copy proxy.ts turns away everything else before it even gets this far.

export const IS_SHARED = process.env.SHARED_ONLY === "1";

export const SHARED_GATE: Gate = { id: "shared", envVar: "SHARED_PASSCODE", label: config.name };

export function visibleSections(): Section[] {
  return IS_SHARED ? config.sections.filter((s) => s.shared) : config.sections;
}

export const findSection = (key: string): Section | undefined => visibleSections().find((s) => s.key === key);

export function gateFor(section: Section | null): Gate | null {
  if (IS_SHARED) return SHARED_GATE;
  // Made-up example data needs no lock.
  if (!section?.lock || IS_SAMPLE) return null;
  // Sections naming the same variable open together.
  return { id: section.lock, envVar: section.lock, label: section.label };
}

/** The gate an unlock request may be for, or null if this copy has no such gate. */
export function gateById(id: string): Gate | null {
  if (IS_SHARED) return id === SHARED_GATE.id ? SHARED_GATE : null;
  const section = config.sections.find((s) => s.lock === id);
  return section ? gateFor(section) : null;
}

export async function isOpen(gate: Gate | null): Promise<boolean> {
  return !gate || tokenValid(gate, (await cookies()).get(cookieName(gate))?.value);
}

export function isRequestOpen(request: NextRequest, section: Section): boolean {
  const gate = gateFor(section);
  return !gate || tokenValid(gate, request.cookies.get(cookieName(gate))?.value);
}

export function navItems(): NavItem[] {
  return visibleSections().map(({ key, label, icon, group }) => ({ href: `/${key}`, label, icon, group }));
}
