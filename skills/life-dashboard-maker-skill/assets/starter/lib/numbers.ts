/** `currency`: "GBP" for money, null for a plain number. */
export function formatNumberFor(locale: string, currency: string | null, value: number, compact = false): string {
  return new Intl.NumberFormat(locale, {
    ...(currency ? { style: "currency", currency } : {}),
    maximumFractionDigits: compact ? 1 : currency ? 0 : 1,
    minimumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(value);
}
