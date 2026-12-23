import Link from "next/link";
import config from "@/dashboard.config";
import { ICONS } from "@/components/icons";
import { KeepUnlocked } from "@/components/KeepUnlocked";
import { LockScreen } from "@/components/LockScreen";
import { Card, IconBadge } from "@/components/ui";
import { gateFor, IS_SHARED, isOpen, visibleSections } from "@/lib/access";
import { todayIso } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { gateProblem } from "@/lib/gates";
import { readDated, readMeals, readWeek } from "@/lib/readers";

/** What is on today, from the sections that know - locked ones stay quiet here. */
function today(): { title: string; href: string; lines: { key: string; when: string; what: string }[] }[] {
  const iso = todayIso();
  return visibleSections().flatMap((section) => {
    if (!IS_SHARED && section.lock) return [];
    if (section.template !== "week" && section.template !== "meals") return [];
    const file = readDated(section, undefined, 7);
    if (!file?.isCurrent) return [];
    const lines =
      section.template === "week"
        ? readWeek(file.source, file.date)
            .data.filter((e) => e.date === iso)
            .map((e) => ({ when: e.time, what: `${e.title} (${e.who.join(", ")})` }))
        : readMeals(file.source, file.date)
            .data.meals.filter((m) => m.date === iso)
            .map((m) => ({ when: m.meal, what: m.dish }));
    return [{ title: section.label, href: `/${section.key}`, lines: lines.map((line, i) => ({ ...line, key: `${i}` })) }];
  });
}

export default async function Home() {
  const gate = gateFor(null);
  if (gate && !(await isOpen(gate))) return <LockScreen gate={gate.id} label={gate.label} problem={gateProblem(gate)} />;

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const page = (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          {formatDate(todayIso(), { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-2 text-4xl font-semibold text-slate-900 sm:text-5xl">
          {greeting}
          {config.owner && !IS_SHARED ? `, ${config.owner}` : ""}.
        </h1>
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {today().map((block) => (
          <Card key={block.href}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">{block.title} today</h2>
              <Link href={block.href} className="text-sm font-medium text-blue-600 hover:underline">
                Whole week
              </Link>
            </div>
            {block.lines.length === 0 && <p className="mt-3 text-sm text-slate-500">Nothing planned.</p>}
            <dl className="mt-3 space-y-2 text-sm">
              {block.lines.map((line) => (
                <div key={line.key} className="flex gap-3">
                  <dt className="w-24 shrink-0 tabular-nums text-slate-500">{line.when}</dt>
                  <dd className="min-w-0 text-slate-900">{line.what}</dd>
                </div>
              ))}
            </dl>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {visibleSections().map((section) => (
          <Link
            key={section.key}
            href={`/${section.key}`}
            className="pressable group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:block sm:p-5 transition-shadow hover:shadow-md"
          >
            <IconBadge icon={ICONS[section.icon]} color={section.color} />
            <div className="min-w-0">
              <h2 className="font-sans text-sm font-semibold tracking-normal text-slate-900 group-hover:text-blue-600 sm:mt-3">{section.label}</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 sm:mt-1">{section.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
  return gate ? <KeepUnlocked gate={gate.id}>{page}</KeepUnlocked> : page;
}
