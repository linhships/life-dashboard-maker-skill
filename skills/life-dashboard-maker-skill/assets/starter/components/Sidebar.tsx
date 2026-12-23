"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, House, Menu, Settings, X, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ICONS } from "@/components/icons";
import type { NavItem } from "@/lib/types";

// The menu: a column on a computer; on a phone a bar at the top with a
// drawer. It only knows the items it is given (lib/access.ts), so the shared
// copy never even mentions what it leaves out.

function MenuLink({ href, label, icon: Icon, active, nested }: { href: string; label: string; icon: LucideIcon; active: boolean; nested?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`menu-link flex w-full items-center gap-3 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
        active ? "bg-slate-900 text-white" : `${nested ? "text-slate-500" : "text-slate-600"} hover:bg-slate-50 hover:text-slate-900`
      }`}
    >
      {!nested && <Icon className="h-[18px] w-[18px] shrink-0" />}
      <span className="min-w-0 flex-1">{label}</span>
    </Link>
  );
}

function MenuGroup({ name, items, isActive }: { name: string; items: NavItem[]; isActive: (href: string) => boolean }) {
  const inside = items.some((item) => isActive(item.href));
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? inside;
  const Icon = ICONS[items[0].icon];
  return (
    <div>
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setOpen(!shown)}
        className={`menu-link flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-sm font-medium ${
          inside ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        }`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1">{name}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${shown ? "rotate-180" : ""}`} />
      </button>
      {shown && (
        <div className="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-3">
          {items.map((item) => (
            <MenuLink key={item.href} {...item} icon={ICONS[item.icon]} active={isActive(item.href)} nested />
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar({ name, letter, items, showSettings }: { name: string; letter: string; items: NavItem[]; showSettings: boolean }) {
  const pathname = usePathname();
  // Which page the drawer was opened on: going to another one closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  // Sections sharing a `group` go under one heading, where the first one stands.
  const entries: (NavItem | { group: string; items: NavItem[] })[] = [];
  for (const item of items) {
    if (!item.group) entries.push(item);
    else {
      const existing = entries.find((e) => "items" in e && e.group === item.group);
      if (existing && "items" in existing) existing.items.push(item);
      else entries.push({ group: item.group, items: [item] });
    }
  }

  return (
    <>
      <div className="glass sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BrandMark letter={letter} className="h-7 w-7 text-base" />
          {name}
        </Link>
        <button
          type="button"
          onClick={() => setOpenOn(open ? null : pathname)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-slate-900/30 md:hidden" onClick={() => setOpenOn(null)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-[translate,visibility] duration-200 md:visible md:sticky md:top-0 md:h-dvh md:w-64 md:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-5 text-sm font-semibold text-slate-900">
          <BrandMark letter={letter} />
          {name}
        </Link>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <MenuLink href="/" label="Home" icon={House} active={pathname === "/"} />
          {entries.map((entry) =>
            "items" in entry ? (
              <MenuGroup key={entry.group} name={entry.group} items={entry.items} isActive={isActive} />
            ) : (
              <MenuLink key={entry.href} {...entry} icon={ICONS[entry.icon]} active={isActive(entry.href)} />
            )
          )}
        </nav>
        {showSettings && (
          <div className="border-t border-slate-200 p-3">
            <MenuLink href="/settings" label="Settings" icon={Settings} active={isActive("/settings")} />
          </div>
        )}
      </aside>
    </>
  );
}
