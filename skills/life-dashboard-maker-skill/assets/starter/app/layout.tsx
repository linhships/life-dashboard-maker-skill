import type { Metadata, Viewport } from "next";
import "./globals.css";
import config from "@/dashboard.config";
import { Sidebar } from "@/components/Sidebar";
import { IS_SHARED, navItems } from "@/lib/access";
import { IS_SAMPLE } from "@/lib/dataDir";
import { THEME_INIT_SCRIPT } from "@/lib/themePrefs";

export const metadata: Metadata = {
  title: { default: config.name, template: `%s · ${config.name}` },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f4ece4" };

// Pages read files from disk, so nothing is ever prepared at build time.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The script below sets data-theme before React starts; that difference is expected.
    <html lang={config.locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-slate-50 font-sans antialiased">
        <div className="flex min-h-dvh flex-col md:flex-row">
          <Sidebar name={config.name} letter={config.letter} items={navItems()} showSettings={!IS_SHARED} />
          <div className="min-w-0 flex-1">
            {IS_SAMPLE && (
              <p className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-xs text-amber-700">
                Example data. Set USE_SAMPLE_DATA=false in .env.local to see your own.
              </p>
            )}
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
