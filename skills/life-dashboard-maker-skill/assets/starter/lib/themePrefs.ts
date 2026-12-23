export type ThemeId = "editorial" | "haven" | "neobrutal";

export const DEFAULT_THEME: ThemeId = "editorial";
const STORAGE_KEY = "dashboard-theme";

export const THEMES: { id: ThemeId; label: string; description: string }[] = [
  { id: "editorial", label: "Editorial", description: "Warm cream, green-charcoal ink, serif headings, soft rounded cards." },
  { id: "haven", label: "Haven", description: "Calmer cream with teal and lavender, slightly tighter corners." },
  { id: "neobrutal", label: "Neobrutal", description: "Flat bold colour, thick black borders, hard shadows, sharp corners." },
];

// Runs in <head> before the first paint, so a saved theme never flashes in.
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});if(${JSON.stringify(
  THEMES.map((t) => t.id).filter((id) => id !== DEFAULT_THEME)
)}.indexOf(t)!==-1)document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

export function readTheme(): ThemeId {
  const set = document.documentElement.getAttribute("data-theme");
  return THEMES.find((t) => t.id === set)?.id ?? DEFAULT_THEME;
}

export function applyTheme(id: ThemeId) {
  if (id === DEFAULT_THEME) document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", id);
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Private browsing: the choice just isn't remembered.
  }
  window.dispatchEvent(new Event("themechange"));
}

export function onThemeChange(callback: () => void): () => void {
  window.addEventListener("themechange", callback);
  return () => window.removeEventListener("themechange", callback);
}
