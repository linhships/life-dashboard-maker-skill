import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import config from "@/dashboard.config";
import { SectionFrame } from "@/components/SectionFrame";
import { FeedView } from "@/components/templates/Feed";
import { MetricsChart } from "@/components/templates/MetricsChart";
import { TablesView } from "@/components/templates/Tables";
import { WeekView } from "@/components/templates/Week";
import { Card, Empty, Kpi, Markdown, Pager } from "@/components/ui";
import { findSection } from "@/lib/access";
import { addDays, todayIso } from "@/lib/dates";
import { formatDate, formatNumber, formatWeek } from "@/lib/format";
import { EVERYONE, folderOf, readDated, readDigest, readFeed, readMeals, readMetrics, readTables, readWeek } from "@/lib/readers";
import type { Section, Template } from "@/lib/types";

// Draws any section that uses a ready template. A section with a page of its
// own (template "custom", app/<key>/page.tsx) never gets here.

type Props = { params: Promise<{ section: string }>; searchParams: Promise<{ date?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findSection((await params).section)?.label };
}

export default async function SectionPage({ params, searchParams }: Props) {
  const key = (await params).section;
  const { date } = await searchParams;
  if (findSection(key)?.template === "custom") notFound();
  return (
    <SectionFrame sectionKey={key}>
      {(section) => TEMPLATES[section.template](section, typeof date === "string" ? date : undefined)}
    </SectionFrame>
  );
}

const TEMPLATES: Record<Template, (section: Section, date?: string) => ReactNode> = {
  week: Week,
  meals: Meals,
  digest: DigestPage,
  feed: Feed,
  metrics: Metrics,
  table: Tables,
  custom: () => null,
};

function Week(section: Section, asked?: string) {
  const file = readDated(section, asked, 7);
  if (!file) {
    return <Empty folder={`${folderOf(section)}/${todayIso()}.md`} example={`| Date | Time | Event | Who | Where |\n|---|---|---|---|---|\n| Mon | 16:00–17:00 | Swimming | ${config.people[0]?.name ?? "Alex"} | Pool |\n| Sat | All day | Picnic | Everyone | Park |`} />;
  }
  const events = readWeek(file.source, file.date).data;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(file.date, i);
    return {
      date,
      weekday: formatDate(date, { weekday: "short" }),
      number: formatDate(date, { day: "numeric" }),
      heading: formatDate(date, { weekday: "long", day: "numeric", month: "long" }),
    };
  });
  const shared = events.some((e) => e.who.includes(EVERYONE)) ? [{ name: EVERYONE, emoji: "🏠" }] : [];
  return (
    <>
      <Pager base={`/${section.key}`} param="date" label={formatWeek(file.date)} previous={file.previous} next={file.next} isCurrent={file.isCurrent} />
      <WeekView key={file.date} days={days} people={[...config.people, ...shared]} events={events} today={todayIso()} />
    </>
  );
}

function Meals(section: Section, asked?: string) {
  const file = readDated(section, asked, 7);
  if (!file) {
    return <Empty folder={`${folderOf(section)}/${todayIso()}.md`} example={"| Day | Meal | Dish | Notes |\n|---|---|---|---|\n| Mon | Dinner | Tomato pasta | Double the sauce |\n\n## Groceries\n- [ ] Tomatoes\n- [ ] Pasta"} />;
  }
  const { meals, text } = readMeals(file.source, file.date).data;
  const today = todayIso();
  const days = [...new Set(meals.map((m) => m.date))].sort();
  return (
    <>
      <Pager base={`/${section.key}`} param="date" label={formatWeek(file.date)} previous={file.previous} next={file.next} isCurrent={file.isCurrent} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {days.map((day) => (
          <Card key={day} className={day === today ? "ring-2 ring-blue-600" : ""}>
            <h2 className="flex items-baseline justify-between text-base font-semibold text-slate-900">
              {formatDate(day, { weekday: "long" })}
              <span className="font-sans text-xs font-medium tracking-normal text-slate-500">{day === today ? "Today" : formatDate(day, { day: "numeric", month: "short" })}</span>
            </h2>
            {meals
              .filter((m) => m.date === day)
              .map((m, i) => (
                <div key={i} className="mt-3 border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{m.meal}</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-900">{m.dish}</p>
                  {m.notes && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{m.notes}</p>}
                </div>
              ))}
          </Card>
        ))}
      </div>
      {text && (
        <Card className="mt-6">
          <Markdown>{text}</Markdown>
        </Card>
      )}
    </>
  );
}

function DigestPage(section: Section, asked?: string) {
  const file = readDated(section, asked, 1);
  if (!file) {
    return <Empty folder={`${folderOf(section)}/${todayIso()}.md`} example={"# Friday briefing\n\n## Around the world\n- **A headline** ([Source](https://example.com)): what happened, in a sentence."} />;
  }
  const digest = readDigest(file.source);
  const label = formatDate(file.date, { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <Pager base={`/${section.key}`} param="date" label={label} previous={file.previous} next={file.next} isCurrent={file.next === null} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {digest.intro && (
          <div className="lg:col-span-2">
            <Markdown>{digest.intro}</Markdown>
          </div>
        )}
        {digest.topics.map((topic) => (
          <Card key={topic.heading}>
            <h2 className="mb-2 text-lg font-semibold text-slate-900">{topic.heading}</h2>
            <Markdown>{topic.body}</Markdown>
          </Card>
        ))}
      </div>
    </>
  );
}

function Feed(section: Section) {
  const posts = readFeed(section).data;
  if (posts.length === 0) {
    return <Empty folder={`${folderOf(section)}/${todayIso()}-snow-day/`} example={"01.jpg\n02.jpg\npost.md      <- the caption, plain text"} />;
  }
  return (
    <FeedView
      items={posts.map((post) => ({
        id: post.id,
        date: formatDate(post.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
        text: post.text,
        media: post.media.map((m) => ({
          video: m.video,
          url: `/api/media/${section.key}?${new URLSearchParams({ post: post.id, file: m.file, v: String(m.version) })}`,
        })),
      }))}
    />
  );
}

function Metrics(section: Section) {
  const metrics = readMetrics(section).data;
  const unit = section.unit ?? "number";
  if (metrics.length === 0) {
    return <Empty folder={`${folderOf(section)}/balances.csv`} example={"date,group,name,value\n2026-01-31,Savings,Rainy day account,2500\n2026-01-31,Pension,Workplace pension,18000"} />;
  }
  const dates = [...new Set(metrics.map((m) => m.date))];
  const groups = [...new Set(metrics.map((m) => m.group))];
  // Accounts aren't all updated on the same day. Each keeps its last value
  // until the next one, or the total would dive whenever one is late.
  const standing = (date: string) => {
    const last = new Map<string, (typeof metrics)[number]>();
    for (const m of metrics) if (m.date <= date) last.set(`${m.group}|${m.name}`, m);
    return [...last.values()];
  };
  const sum = (date: string, group?: string) =>
    standing(date).filter((m) => !group || m.group === group).reduce((total, m) => total + m.value, 0);
  const latest = dates[dates.length - 1];
  const before = dates[dates.length - 2];
  const compare = (group?: string) => {
    if (!before) return {};
    const change = sum(latest, group) - sum(before, group);
    if (Math.round(change) === 0) return { note: "unchanged" };
    return {
      note: `${change > 0 ? "+" : "−"}${formatNumber(Math.abs(change), unit)} since ${formatDate(before)}`,
      tone: change > 0 ? ("up" as const) : ("down" as const),
    };
  };
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Total" value={formatNumber(sum(latest), unit)} {...compare()} />
        {groups.length > 1 && groups.map((g) => <Kpi key={g} label={g} value={formatNumber(sum(latest, g), unit)} {...compare(g)} />)}
      </div>
      {dates.length > 1 && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Over time</h2>
          <MetricsChart locale={config.locale} currency={unit === "currency" ? config.currency : null} groups={groups} rows={dates.map((date) => ({ date, ...Object.fromEntries(groups.map((g) => [g, sum(date, g)])) }))} />
        </Card>
      )}
      <Card>
        <h2 className="text-lg font-semibold text-slate-900">On {formatDate(latest, { day: "numeric", month: "long", year: "numeric" })}</h2>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {standing(latest).map((m, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-2.5 pr-3 text-slate-900">
                  {m.name}
                  <span className="block text-xs text-slate-500">
                    {[m.name !== m.group && m.group, m.date !== latest && `last updated ${formatDate(m.date)}`].filter(Boolean).join(" · ")}
                  </span>
                </td>
                <td className="py-2.5 text-right tabular-nums text-slate-900">{formatNumber(m.value, unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Tables(section: Section) {
  const tables = readTables(section).data;
  if (tables.length === 0) {
    return <Empty folder={`${folderOf(section)}/vouchers.md`} example={"| Shop | Code | Expires | Notes |\n|---|---|---|---|\n| example.com | WELCOME10 | 2026-12-31 | First order |"} />;
  }
  return <TablesView tables={tables} today={todayIso()} />;
}
