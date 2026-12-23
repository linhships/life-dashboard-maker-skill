"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import type { WeekEvent } from "@/lib/readers";

export interface WeekDay {
  date: string;
  weekday: string;
  number: string;
  heading: string;
}

// One day at a time, a column per person: read a day across instead of
// guessing from one long list whose morning is whose.
export function WeekView({ days, people, events, today }: { days: WeekDay[]; people: { name: string; emoji: string }[]; events: WeekEvent[]; today: string }) {
  const [selected, setSelected] = useState(() => (days.some((d) => d.date === today) ? today : days[0].date));
  const day = days.find((d) => d.date === selected) ?? days[0];
  const todays = events.filter((e) => e.date === day.date);

  return (
    <>
      {/* Seven buttons big enough to tap: on the narrowest phones the strip scrolls. */}
      <div role="group" aria-label="Day" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto sm:gap-1.5 px-4 pb-1 sm:mx-0 sm:px-0">
        {days.map((d) => {
          const on = d.date === day.date;
          const busy = events.some((e) => e.date === d.date);
          return (
            <button
              key={d.date}
              type="button"
              aria-pressed={on}
              aria-label={d.heading}
              onClick={() => setSelected(d.date)}
              className={`flex min-w-11 flex-1 flex-col items-center rounded-xl border px-1 py-2 ${
                on
                  ? "border-slate-900 bg-slate-900 text-white"
                  : d.date === today
                    ? "border-blue-600 bg-blue-50 text-slate-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className={`text-[11px] font-semibold uppercase tracking-wide ${on ? "text-white/75" : "text-slate-500"}`}>{d.weekday}</span>
              <span className="text-lg font-semibold leading-tight">{d.number}</span>
              <span aria-hidden className={`mt-0.5 h-1 w-1 rounded-full ${busy ? "bg-current" : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          {day.heading}
          {day.date === today && (
            <span className="rounded-full bg-blue-600 px-2 py-0.5 font-sans text-[11px] font-semibold tracking-normal text-white">Today</span>
          )}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {people.map((person) => {
            const own = todays.filter((e) => e.who.includes(person.name));
            return (
              <div key={person.name} className="min-w-0">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <span aria-hidden>{person.emoji}</span>
                  {person.name}
                </h3>
                {own.length === 0 && <p className="text-xs text-slate-500">Free</p>}
                <ul className="space-y-2">
                  {own.map((event, i) => (
                    <li key={i} className={`rounded-lg border border-slate-200 px-2.5 py-2 ${event.allDay ? "bg-amber-50" : "bg-white"}`}>
                      <p className="text-[13px] font-semibold leading-snug text-slate-900">{event.title}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500">{event.time}</p>
                      {event.where && (
                        <p className="mt-0.5 flex gap-1 text-xs leading-snug text-slate-500">
                          <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                          <span className="min-w-0 break-words">{event.where}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
