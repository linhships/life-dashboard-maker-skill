import Link from "next/link";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { ICON_BADGE, type ThemeColor } from "@/lib/theme";

// The small set of pieces every page is built from. Use these before
// inventing new ones: that is what keeps the dashboard looking like one thing.

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>{children}</section>;
}

export function IconBadge({ icon: Icon, color }: { icon: LucideIcon; color: ThemeColor }) {
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ICON_BADGE[color]}`}>
      <Icon className="h-5 w-5" />
    </span>
  );
}

/** A number worth seeing at a glance. `change` is written out, never colour alone. */
export function Kpi({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "up" | "down" }) {
  return (
    <Card>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      {note && (
        <p className={`mt-1 text-xs ${tone === "up" ? "text-emerald-700" : tone === "down" ? "text-rose-700" : "text-slate-500"}`}>{note}</p>
      )}
    </Card>
  );
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ a: ({ href, children: text }) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a> }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** Previous / current / next, for pages with one file per day or week. */
export function Pager({ base, param, label, previous, next, isCurrent }: { base: string; param: string; label: string; previous: string | null; next: string | null; isCurrent: boolean }) {
  const arrow = "flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white";
  const step = (to: string | null, text: string, Icon: LucideIcon) =>
    to ? (
      <Link href={`${base}?${param}=${to}`} aria-label={text} className={`${arrow} pressable text-slate-600 hover:bg-slate-100`}>
        <Icon className="h-4 w-4" />
      </Link>
    ) : (
      <span className={`${arrow} text-slate-300`} aria-hidden>
        <Icon className="h-4 w-4" />
      </span>
    );
  return (
    <div className="mb-4 flex items-center gap-3">
      {step(previous, "Previous", ChevronLeft)}
      {step(next, "Next", ChevronRight)}
      <p className="text-base font-semibold text-slate-900">{label}</p>
      {!isCurrent && (
        <Link href={base} className="ml-auto text-sm font-medium text-blue-600 hover:underline">
          Latest
        </Link>
      )}
    </div>
  );
}

/** Nothing there yet: say where the files go and what one looks like. */
export function Empty({ folder, example }: { folder: string; example: string }) {
  return (
    <Card>
      <p className="text-sm text-slate-700">
        Nothing here yet. Put a file like this in <code className="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs">{folder}</code>
      </p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">{example}</pre>
    </Card>
  );
}
