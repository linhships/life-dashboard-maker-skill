// Accent colours for icon badges and pills. The names are Tailwind's, the
// actual colours come from the theme (app/globals.css) - "blue" is forest
// green in the default one. Spelled out in full because Tailwind only
// generates classes it can find as whole words.
export type ThemeColor = "blue" | "purple" | "emerald" | "amber" | "rose" | "orange" | "slate";

export const ICON_BADGE: Record<ThemeColor, string> = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  orange: "bg-orange-50 text-orange-600",
  slate: "bg-slate-100 text-slate-600",
};

// Charts can't use classes; these read the same theme colours.
export const CHART_COLORS = [
  "var(--color-blue-600)",
  "var(--color-purple-600)",
  "var(--color-amber-600)",
  "var(--color-rose-600)",
  "var(--color-orange-600)",
  "var(--color-emerald-600)",
];
