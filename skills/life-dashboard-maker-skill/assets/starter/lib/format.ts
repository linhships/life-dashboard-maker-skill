import config from "@/dashboard.config";
import { addDays, fromIso } from "@/lib/dates";
import { formatNumberFor } from "@/lib/numbers";

// Dates and numbers the way dashboard.config.ts asks for. For the server
// only: a browser component importing this would carry the whole config -
// every section's and person's name - into the shared copy's scripts.

export function formatDate(iso: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }): string {
  return fromIso(iso).toLocaleDateString(config.locale, options);
}

/** "5 – 11 January" for the week starting on that day. */
export function formatWeek(monday: string): string {
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  return `${formatDate(monday, sameMonth ? { day: "numeric" } : undefined)} – ${formatDate(sunday)}`;
}

export const formatNumber = (value: number, unit: "currency" | "number" = "number") =>
  formatNumberFor(config.locale, unit === "currency" ? config.currency : null, value);
