// Dates are plain "YYYY-MM-DD" text in this computer's time zone. Never
// toISOString() for "today": that is UTC, and wrong around midnight.
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => toIso(new Date());

/** Midday, so a clock change can't push a date onto its neighbour. */
export const fromIso = (iso: string) => new Date(`${iso}T12:00:00`);

export function isRealDate(iso: string): boolean {
  return ISO_DATE.test(iso) && toIso(fromIso(iso)) === iso;
}

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((fromIso(to).getTime() - fromIso(from).getTime()) / 86_400_000);
}

/** Finds a date inside free text: 2026-01-31, 31/01/2026 or 31.1.2026 (day first). */
export function findDate(text: string): string | null {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return isRealDate(iso[0]) ? iso[0] : null;
  const dayFirst = text.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/);
  if (!dayFirst) return null;
  const candidate = `${dayFirst[3]}-${dayFirst[2].padStart(2, "0")}-${dayFirst[1].padStart(2, "0")}`;
  return isRealDate(candidate) ? candidate : null;
}
