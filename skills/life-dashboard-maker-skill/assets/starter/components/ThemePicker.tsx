"use client";

import { useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { applyTheme, DEFAULT_THEME, onThemeChange, readTheme, THEMES, type ThemeId } from "@/lib/themePrefs";

// Each preview is drawn with its theme's own colours, copied from globals.css.
const SWATCH: Record<ThemeId, { page: string; card: string; ink: string; accent: string; second: string; radius: number; border: string }> = {
  editorial: { page: "#f4ece4", card: "#fffdfb", ink: "#1f2923", accent: "#2f6b4f", second: "#c4614a", radius: 14, border: "1px solid #e2d7c9" },
  haven: { page: "#f2ede2", card: "#fdfcf8", ink: "#26231d", accent: "#18786a", second: "#8b6cc9", radius: 12, border: "1px solid #e2ddd0" },
  neobrutal: { page: "#fdfcf2", card: "#ffffff", ink: "#0a0a0a", accent: "#bc4a16", second: "#b478d9", radius: 4, border: "2px solid #000" },
};

export function ThemePicker() {
  const current = useSyncExternalStore(onThemeChange, readTheme, () => DEFAULT_THEME);
  return (
    <div role="radiogroup" aria-label="Theme" className="grid gap-4 sm:grid-cols-3">
      {THEMES.map(({ id, label, description }) => {
        const s = SWATCH[id];
        const box = { background: s.card, border: s.border, borderRadius: s.radius };
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={current === id}
            onClick={() => applyTheme(id)}
            className={`relative rounded-2xl border-2 bg-white p-4 text-left ${current === id ? "border-blue-600" : "border-slate-200"}`}
          >
            <span className="flex h-20 gap-2 p-3" style={{ background: s.page, borderRadius: s.radius, border: s.border }}>
              <span className="flex-1 p-2" style={box}>
                <span className="block h-2 w-3/4 rounded-sm" style={{ background: s.ink }} />
                <span className="mt-2 block h-2 w-1/2 rounded-sm" style={{ background: s.accent }} />
              </span>
              <span className="w-1/3" style={{ ...box, background: s.second }} />
            </span>
            <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              {label}
              {current === id && <Check className="h-4 w-4 text-blue-600" />}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-slate-500">{description}</span>
          </button>
        );
      })}
    </div>
  );
}
