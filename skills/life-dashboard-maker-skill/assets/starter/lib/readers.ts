import fs from "fs";
import path from "path";
import config from "@/dashboard.config";
import { DATA_ROOT } from "@/lib/dataDir";
import { addDays, daysBetween, fromIso, isRealDate, todayIso } from "@/lib/dates";
import { column, parseCsv, parseMarkdown, plain, type Table } from "@/lib/tables";
import type { Section, Template } from "@/lib/types";

// The only file that reads your data folder. Everything is read afresh on
// every page load, so saving a file and refreshing is all it takes - only
// changes to the code need a rebuild.
//
// A line that can't be read is never dropped silently: it goes on the
// `problems` list, which the Settings page shows.

export interface Reading<T> {
  data: T;
  problems: string[];
}

export const folderOf = (section: Section) =>
  path.join(/* turbopackIgnore: true */ DATA_ROOT, section.folder ?? section.key);

function list(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith(".") && !e.name.startsWith("_"));
  } catch {
    return [];
  }
}

const readText = (file: string) => fs.readFileSync(file, "utf8");
const byName = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

// --- dated files (week, meals, digest) --------------------------------------

/** Dates of the YYYY-MM-DD….md files in a folder, oldest first. */
function datedFiles(section: Section): { date: string; file: string }[] {
  return list(folderOf(section))
    .filter((e) => e.isFile() && e.name.endsWith(".md") && isRealDate(e.name.slice(0, 10)))
    .map((e) => ({ date: e.name.slice(0, 10), file: path.join(folderOf(section), e.name) }))
    .sort((a, b) => byName(a.date, b.date));
}

export interface Dated {
  date: string;
  previous: string | null;
  next: string | null;
  isCurrent: boolean;
  source: string;
}

/**
 * The file asked for, else the one covering today, else the latest before
 * today, else the first one ahead. `days`: how long one file is valid.
 */
export function readDated(section: Section, asked: string | undefined, days: number): Dated | null {
  const files = datedFiles(section);
  if (files.length === 0) return null;
  const today = todayIso();
  const covers = (date: string) => date <= today && daysBetween(date, today) < days;
  let index = files.findIndex((f) => f.date === asked);
  if (index < 0) index = files.findLastIndex((f) => covers(f.date));
  if (index < 0) index = files.findLastIndex((f) => f.date <= today);
  if (index < 0) index = 0;
  const chosen = files[index];
  return {
    date: chosen.date,
    previous: files[index - 1]?.date ?? null,
    next: files[index + 1]?.date ?? null,
    isCurrent: covers(chosen.date),
    source: readText(chosen.file),
  };
}

// --- week: | Date | Time | Event | Who | Where | ----------------------------

export interface WeekEvent {
  date: string;
  time: string;
  allDay: boolean;
  title: string;
  who: string[];
  where: string;
}

export const EVERYONE = "Everyone";

export function readWeek(source: string, monday: string): Reading<WeekEvent[]> {
  const problems: string[] = [];
  const events: WeekEvent[] = [];
  for (const table of parseMarkdown(source).tables) {
    const at = {
      date: column(table, "date", "day"),
      time: column(table, "time"),
      event: column(table, "event", "what", "title"),
      who: column(table, "who", "person", "people"),
      where: column(table, "where", "location", "place"),
    };
    if (at.date < 0 || at.event < 0) {
      problems.push(`a table without a Date and an Event column (it has: ${table.columns.join(", ")})`);
      continue;
    }
    for (const row of table.rows) {
      const cell = (i: number) => (i < 0 ? "" : plain(row[i]));
      const date = weekdayToDate(cell(at.date), monday);
      if (!date || !cell(at.event)) {
        problems.push(`unreadable row: ${row.join(" | ")}`);
        continue;
      }
      const time = cell(at.time);
      const allDay = time === "" || /^all[ -]?day$/i.test(time);
      const names = cell(at.who).split(/\s*(?:,|&|\+|\/|\band\b)\s*/i).filter(Boolean);
      const known = config.people.filter((p) => names.some((n) => n.toLowerCase() === p.name.toLowerCase()));
      const unknown = names.filter(
        (n) => n.toLowerCase() !== EVERYONE.toLowerCase() && !known.some((p) => p.name.toLowerCase() === n.toLowerCase())
      );
      if (unknown.length) problems.push(`nobody called "${unknown.join(", ")}" in dashboard.config.ts, shown under ${EVERYONE}`);
      events.push({
        date,
        time: allDay ? "All day" : time,
        allDay,
        title: cell(at.event),
        who: known.length === 0 || unknown.length ? [...known.map((p) => p.name), EVERYONE] : known.map((p) => p.name),
        where: cell(at.where),
      });
    }
  }
  const order = (e: WeekEvent) => (e.allDay ? "" : e.time.replace(/^(\d):/, "0$1:"));
  events.sort((a, b) => a.date.localeCompare(b.date) || order(a).localeCompare(order(b)));
  return { data: events, problems };
}

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** "2026-01-05" or "Mon" / "Monday" (of the file's week) -> a date. */
function weekdayToDate(text: string, monday: string): string | null {
  const iso = text.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (iso) return isRealDate(iso) ? iso : null;
  const wanted = WEEKDAYS.indexOf(text.slice(0, 3).toLowerCase());
  if (wanted < 0) return null;
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i);
    if ((fromIso(day).getDay() + 6) % 7 === wanted) return day;
  }
  return null;
}

// --- meals: | Day | Meal | Dish | Notes |, then free text -------------------

export interface Meal {
  date: string;
  meal: string;
  dish: string;
  notes: string;
}

export function readMeals(source: string, monday: string): Reading<{ meals: Meal[]; text: string }> {
  const problems: string[] = [];
  const meals: Meal[] = [];
  const parts = parseMarkdown(source);
  for (const table of parts.tables) {
    const at = {
      day: column(table, "day", "date"),
      meal: column(table, "meal"),
      dish: column(table, "dish", "what"),
      notes: column(table, "notes", "note"),
    };
    if (at.day < 0 || at.dish < 0) {
      problems.push(`a table without a Day and a Dish column (it has: ${table.columns.join(", ")})`);
      continue;
    }
    for (const row of table.rows) {
      const cell = (i: number) => (i < 0 ? "" : plain(row[i]));
      const date = weekdayToDate(cell(at.day), monday);
      if (!date || !cell(at.dish)) problems.push(`unreadable row: ${row.join(" | ")}`);
      else meals.push({ date, meal: cell(at.meal) || "Dinner", dish: cell(at.dish), notes: cell(at.notes) });
    }
  }
  return { data: { meals, text: parts.text }, problems };
}

// --- digest: "## Topic" sections of any markdown ----------------------------

export interface Digest {
  title: string | null;
  intro: string;
  topics: { heading: string; body: string }[];
}

export function readDigest(source: string): Digest {
  const text = source.replace(/\r\n?/g, "\n");
  const title = text.match(/^#\s+(.*)$/m)?.[1].trim() ?? null;
  const [intro, ...rest] = text.replace(/^#\s+.*$/m, "").split(/^##\s+/m);
  return {
    title,
    intro: intro.trim(),
    topics: rest.map((part) => {
      const [heading, ...body] = part.split("\n");
      return { heading: heading.trim(), body: body.join("\n").trim() };
    }),
  };
}

// --- table: every .md table and .csv file -----------------------------------

export function readTables(section: Section): Reading<(Table & { title: string })[]> {
  const problems: string[] = [];
  const tables: (Table & { title: string })[] = [];
  const files = list(folderOf(section))
    .filter((e) => e.isFile() && /\.(md|csv)$/i.test(e.name))
    .map((e) => e.name)
    .sort(byName);
  for (const name of files) {
    const source = readText(path.join(folderOf(section), name));
    const fallback = name.replace(/\.\w+$/, "").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());
    if (/\.csv$/i.test(name)) {
      const table = parseCsv(source);
      if (table) tables.push({ ...table, title: fallback });
      else problems.push(`${name} is empty`);
      continue;
    }
    const parts = parseMarkdown(source);
    if (parts.tables.length === 0) problems.push(`${name} has no table in it`);
    for (const table of parts.tables) tables.push({ ...table, title: table.title ?? parts.title ?? fallback });
  }
  return { data: tables, problems };
}

// --- metrics: date,group,name,value (CSV) -----------------------------------

export interface Metric {
  date: string;
  group: string;
  name: string;
  value: number;
}

export function readMetrics(section: Section): Reading<Metric[]> {
  const problems: string[] = [];
  const metrics: Metric[] = [];
  for (const entry of list(folderOf(section)).filter((e) => e.isFile() && /\.csv$/i.test(e.name))) {
    const table = parseCsv(readText(path.join(folderOf(section), entry.name)));
    if (!table) continue;
    const at = {
      date: column(table, "date"),
      group: column(table, "group", "type", "bucket", "category"),
      name: column(table, "name", "account"),
      value: column(table, "value", "amount", "balance"),
    };
    if (at.date < 0 || at.value < 0) {
      problems.push(`${entry.name} needs a date and a value column (it has: ${table.columns.join(", ")})`);
      continue;
    }
    table.rows.forEach((row, i) => {
      const value = parseNumber(row[at.value]);
      const date = row[at.date];
      if (value === null || !isRealDate(date)) {
        problems.push(`${entry.name}, line ${i + 2}: ${row.join(", ")}`);
        return;
      }
      const name = at.name < 0 ? "" : row[at.name];
      metrics.push({ date, group: (at.group < 0 ? name : row[at.group]) || "Total", name: name || "Total", value });
    });
  }
  metrics.sort((a, b) => a.date.localeCompare(b.date));
  return { data: metrics, problems };
}

/** "£1,234.50" -> 1234.5. Decimal commas are refused rather than misread. */
function parseNumber(text: string): number | null {
  const cleaned = text.replace(/[^\d.,()-]/g, "");
  if (/,\d{1,2}$/.test(cleaned)) return null;
  const number = Number(cleaned.replaceAll(",", "").replace(/^\((.*)\)$/, "-$1"));
  return cleaned && Number.isFinite(number) ? number : null;
}

// --- feed: one folder per post ----------------------------------------------

export interface FeedPost {
  id: string;
  date: string;
  text: string;
  media: { file: string; video: boolean; version: number }[];
}

const POST_ID = /^\d{4}-\d{2}-\d{2}(-[A-Za-z0-9_-]{1,80})?$/;
const PHOTO = /\.(jpe?g|png|webp)$/i;
const VIDEO = /\.(mp4|mov|m4v)$/i;

export function readFeed(section: Section): Reading<FeedPost[]> {
  const problems: string[] = [];
  const posts: FeedPost[] = [];
  for (const entry of list(folderOf(section))) {
    if (!entry.isDirectory()) continue;
    if (!POST_ID.test(entry.name) || !isRealDate(entry.name.slice(0, 10))) {
      problems.push(`folder "${entry.name}" isn't named like 2026-01-31-snow-day`);
      continue;
    }
    const dir = path.join(folderOf(section), entry.name);
    const files = list(dir).filter((e) => e.isFile()).map((e) => e.name).sort(byName);
    const media = files
      .filter((f) => PHOTO.test(f) || VIDEO.test(f))
      .map((file) => ({ file, video: VIDEO.test(file), version: Math.round(fs.statSync(path.join(dir, file)).mtimeMs) }));
    const heic = files.filter((f) => /\.hei[cf]$/i.test(f));
    if (heic.length) problems.push(`${entry.name}: ${heic.join(", ")} can't be shown - save as JPEG`);
    const text = files.includes("post.md") ? readText(path.join(dir, "post.md")).trim() : "";
    if (media.length || text) posts.push({ id: entry.name, date: entry.name.slice(0, 10), text, media });
    else problems.push(`${entry.name} is empty`);
  }
  posts.sort((a, b) => b.id.localeCompare(a.id));
  return { data: posts, problems };
}

/** The file behind a photo request - only ever one the feed itself lists. */
export function feedFile(section: Section, post: string, file: string): { path: string; video: boolean } | null {
  if (!POST_ID.test(post)) return null;
  const dir = path.join(folderOf(section), post);
  const entry = list(dir).find((e) => e.isFile() && e.name === file && (PHOTO.test(file) || VIDEO.test(file)));
  return entry ? { path: path.join(dir, entry.name), video: VIDEO.test(entry.name) } : null;
}

// --- is everything wired up? ------------------------------------------------

export interface Health {
  section: Section;
  status: "ok" | "empty" | "missing" | "problems";
  folder: string;
  found: string;
  problems: string[];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function checkSection(section: Section): Health {
  const folder = folderOf(section);
  if (!fs.existsSync(folder)) return { section, status: "missing", folder, found: "The folder doesn't exist yet", problems: [] };
  let count = 0;
  let found = "";
  let problems: string[] = [];
  const dated = (read: (source: string, date: string) => string[], unit: string) => {
    const files = datedFiles(section);
    count = files.length;
    found = count ? `${plural(count, unit)}, newest ${files[count - 1].date}` : "";
    problems = files.flatMap((f) => read(readText(f.file), f.date).map((p) => `${path.basename(f.file)}: ${p}`));
  };
  const check: Record<Template, () => void> = {
    week: () => dated((s, d) => readWeek(s, d).problems, "week"),
    meals: () => dated((s, d) => readMeals(s, d).problems, "week"),
    digest: () => dated(() => [], "digest"),
    table: () => {
      const r = readTables(section);
      [count, problems] = [r.data.length, r.problems];
      found = plural(count, "table");
    },
    metrics: () => {
      const r = readMetrics(section);
      [count, problems] = [r.data.length, r.problems];
      found = `${plural(count, "value")}, newest ${r.data.at(-1)?.date}`;
    },
    feed: () => {
      const r = readFeed(section);
      [count, problems] = [r.data.length, r.problems];
      found = `${plural(count, "post")}, newest ${r.data[0]?.date}`;
    },
    custom: () => {
      count = list(folder).length;
      found = plural(count, "file");
    },
  };
  check[section.template]();
  if (problems.length) return { section, status: "problems", folder, found: found || "Nothing readable", problems };
  return { section, status: count ? "ok" : "empty", folder, found: count ? found : "Nothing in it yet", problems };
}
