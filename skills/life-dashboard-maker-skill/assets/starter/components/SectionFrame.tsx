import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { KeepUnlocked } from "@/components/KeepUnlocked";
import { LockScreen } from "@/components/LockScreen";
import { findSection, gateFor, isOpen } from "@/lib/access";
import { gateProblem } from "@/lib/gates";
import type { Section } from "@/lib/types";

/**
 * Every section page starts with this - your own pages too. It checks the
 * section exists on this copy, asks for its passcode if it has one, and draws
 * the heading. `children` is a function so that nothing is read from disk
 * until the lock is open.
 */
export async function SectionFrame({
  sectionKey,
  children,
}: {
  sectionKey: string;
  children: (section: Section) => ReactNode | Promise<ReactNode>;
}) {
  const section = findSection(sectionKey);
  if (!section) notFound();
  const gate = gateFor(section);
  if (gate && !(await isOpen(gate))) return <LockScreen gate={gate.id} label={gate.label} problem={gateProblem(gate)} />;

  const page = (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6 sm:mb-8">
        {section.group && (
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{section.group}</p>
        )}
        <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">{section.label}</h1>
        <p className="mt-2 text-sm text-slate-500">{section.description}</p>
      </header>
      {await children(section)}
    </main>
  );
  return gate ? <KeepUnlocked gate={gate.id}>{page}</KeepUnlocked> : page;
}
