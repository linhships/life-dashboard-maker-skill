"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import { daysBetween, findDate } from "@/lib/dates";
import { plain, type Table } from "@/lib/tables";

// Any table, made useful: search, soonest date first, a countdown on dates,
// a copy button on codes, links that open.
const DATE_COLUMN = /date|due|expir|until|by when/i;
const CODE_COLUMN = /code|voucher|number|ref/i;

export function TablesView({ tables, today }: { tables: (Table & { title: string })[]; today: string }) {
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState("");
  const table = tables[Math.min(index, tables.length - 1)];
  const dateAt = table.columns.findIndex((c) => DATE_COLUMN.test(c));

  const rows = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = table.rows.filter((r) => words.every((w) => r.join(" ").toLowerCase().includes(w)));
    if (dateAt < 0) return found;
    // Coming up first, then rows without a date, then what is past.
    const rank = (r: string[]) => {
      const date = findDate(r[dateAt]);
      return !date ? "1" : date >= today ? `0${date}` : `2${date}`;
    };
    return [...found].sort((a, b) => rank(a).localeCompare(rank(b)));
  }, [table, query, dateAt, today]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="List" className="flex flex-wrap gap-2">
          {tables.map((t, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={t === table}
              onClick={() => setIndex(i)}
              className={`rounded-full border px-3.5 py-2 text-sm font-medium ${
                t === table ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.title}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search {table.title}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm"
          />
        </label>
      </div>

      {rows.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Nothing found.</p>}

      {/* A wide table can't be read on a phone: there each row is a card. */}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row, r) => {
          const date = dateAt < 0 ? null : findDate(row[dateAt]);
          return (
            <li key={r} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-sm font-semibold text-slate-900">
                  <Cell text={row[0]} />
                </p>
                {date && <Countdown days={daysBetween(today, date)} />}
              </div>
              <dl className="mt-2 space-y-1.5 text-sm">
                {table.columns.slice(1).map((name, i) => {
                  const text = row[i + 1];
                  if (!text) return null;
                  return (
                    <div key={name} className="flex gap-2">
                      <dt className="w-20 shrink-0 text-xs leading-5 text-slate-500">{plain(name)}</dt>
                      <dd className="min-w-0 break-words text-slate-700">
                        {CODE_COLUMN.test(name) ? <Code text={plain(text)} /> : <Cell text={text} />}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Countdown({ days }: { days: number }) {
  const text = days < 0 ? "past" : days === 0 ? "today" : days === 1 ? "tomorrow" : `${days} days`;
  const tone = days < 0 ? "bg-slate-100 text-slate-500" : days <= 7 ? "bg-rose-50 text-rose-700" : days <= 30 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700";
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{text}</span>;
}

/** Text, with [links](https://…) and bare web addresses made to work. */
function Cell({ text }: { text: string }) {
  const link = text.match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/) ?? text.match(/((https?:\/\/[^\s)]+))/);
  if (!link || link.index === undefined) return <>{plain(text)}</>;
  return (
    <>
      {plain(text.slice(0, link.index))}{" "}
      <a href={link[2]} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
        {link[1].replace(/^https?:\/\/(www\.)?/, "")}
      </a>{" "}
      {plain(text.slice(link.index + link[0].length))}
    </>
  );
}

function Code({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const Icon = state === "done" ? Check : Copy;
  return (
    <button
      type="button"
      title="Copy"
      onClick={async () => {
        // The clipboard only exists on localhost and https - both true here.
        const ok = await navigator.clipboard?.writeText(text).then(() => true, () => false);
        setState(ok ? "done" : "failed");
        setTimeout(() => setState("idle"), 2000);
      }}
      className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-left font-mono text-xs text-slate-900"
    >
      <span className="select-all break-all">{text}</span>
      <Icon className="h-3 w-3 shrink-0" />
      <span className="sr-only" role="status">
        {state === "done" ? "Copied" : state === "failed" ? "Couldn't copy" : ""}
      </span>
    </button>
  );
}
