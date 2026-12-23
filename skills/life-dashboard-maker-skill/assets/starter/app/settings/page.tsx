import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ThemePicker } from "@/components/ThemePicker";
import { Card } from "@/components/ui";
import { IS_SHARED, visibleSections } from "@/lib/access";
import { DATA_ROOT, IS_SAMPLE } from "@/lib/dataDir";
import { checkSection, type Health } from "@/lib/readers";

export const metadata: Metadata = { title: "Settings" };

const STATUS: Record<Health["status"], { label: string; className: string }> = {
  ok: { label: "OK", className: "bg-emerald-50 text-emerald-700" },
  empty: { label: "Empty", className: "bg-slate-100 text-slate-600" },
  missing: { label: "No folder", className: "bg-amber-50 text-amber-700" },
  problems: { label: "Check", className: "bg-rose-50 text-rose-700" },
};

// Every page keeps working when a file is missing or odd - so this is the
// place that says so out loud. First stop when a page is unexpectedly empty.
export default function SettingsPage() {
  if (IS_SHARED) notFound();
  return (
    <main className="mx-auto max-w-4xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">Settings</h1>
      </header>

      <section>
        <h2 className="text-xl font-semibold text-slate-900">Look</h2>
        <p className="mb-4 mt-1 text-sm text-slate-500">Remembered on this device.</p>
        <ThemePicker />
      </section>

      <section>
        <h2 className="text-xl font-semibold text-slate-900">Where the data comes from</h2>
        <p className="mb-4 mt-1 text-sm text-slate-500">
          {IS_SAMPLE ? "Example data" : "Your files"} in <code className="break-all">{DATA_ROOT}</code>
        </p>
        <Card>
          <ul className="divide-y divide-slate-100">
            {visibleSections()
              .map(checkSection)
              .map((h) => {
                // A locked section's contents don't belong on an open page.
                const problems = h.section.lock ? [] : h.problems;
                return (
                  <li key={h.section.key} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Link href={`/${h.section.key}`} className="hover:underline">
                        {h.section.label}
                      </Link>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[h.status].className}`}>{STATUS[h.status].label}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">{h.found}</p>
                    <p className="mt-0.5 break-all text-xs text-slate-500">{h.folder}</p>
                    {h.problems.length > 0 && problems.length === 0 && <p className="mt-1 text-xs text-rose-700">{h.problems.length} lines can&apos;t be read</p>}
                    {problems.slice(0, 5).map((p, i) => (
                      <p key={i} className="mt-1 break-words text-xs text-rose-700">
                        {p}
                      </p>
                    ))}
                    {problems.length > 5 && <p className="mt-1 text-xs text-rose-700">and {problems.length - 5} more</p>}
                  </li>
                );
              })}
          </ul>
        </Card>
      </section>
    </main>
  );
}
