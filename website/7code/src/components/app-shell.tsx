"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Shield,
  Users,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import { btn, cx } from "./ui";
import { logout } from "@/actions/auth";

const icons = {
  dashboard: LayoutDashboard,
  orders: Inbox,
  settings: Settings,
  portfolio: FolderKanban,
  users: Users,
  admin: Shield,
  new: Plus,
};

export type NavItem = { href: string; label: string; icon: keyof typeof icons; badge?: number; exact?: boolean };

/* Rama panelu: boczne menu na desktopie, górny pasek z wysuwanym menu na telefonie.
   Treść podmienia się z animacją strony, a menu stoi w miejscu. */
export function AppShell({
  children,
  nav,
  area,
  user,
  cta,
  switchTo,
}: {
  children: React.ReactNode;
  nav: NavItem[];
  area: string;
  user: { name: string; email: string; initials: string };
  cta?: { href: string; label: string };
  switchTo?: { href: string; label: string };
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);

  // Zamknij menu po przejściu na inną stronę (bez efektu, zgodnie z zasadami Reacta).
  if (openedAt !== path) {
    setOpenedAt(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/"));

  const links = (
    <nav className="flex flex-col gap-0.5" aria-label={area}>
      {nav.map((i) => {
        const Icon = icons[i.icon];
        const active = isActive(i);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200",
              active ? "bg-white/[0.07] text-fg" : "text-muted hover:bg-white/[0.04] hover:text-fg",
            )}
          >
            {active && <span className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-fg" />}
            <Icon size={17} strokeWidth={1.75} />
            <span className="flex-1">{i.label}</span>
            {!!i.badge && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-fg px-1.5 font-mono text-[10.5px] font-semibold text-ink tabular">{i.badge}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const bottom = (
    <div className="space-y-3">
      {switchTo && (
        <Link href={switchTo.href} className="flex h-10 items-center justify-between rounded-xl border border-dashed border-line-strong px-3 text-[13px] text-muted transition-colors hover:border-fg/40 hover:text-fg">
          {switchTo.label} <ArrowUpRight size={14} />
        </Link>
      )}
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-[12px] font-semibold text-ink">{user.initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium">{user.name}</p>
          <p className="truncate text-[12px] text-dim">{user.email}</p>
        </div>
        <form action={logout}>
          <button className={cx(btn.ghost, "size-9 px-0")} aria-label="Wyloguj" title="Wyloguj">
            <LogOut size={16} />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
      {/* desktop */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-6 py-6 lg:flex">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Strona główna 7code">
            <Logo />
          </Link>
          <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">{area}</span>
        </div>
        {cta && (
          <Link href={cta.href} className={cx(btn.primary, "mt-8 w-full")}>
            <Plus size={16} /> {cta.label}
          </Link>
        )}
        <div className="mt-6 flex-1">{links}</div>
        {bottom}
      </aside>

      {/* telefon */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/" aria-label="Strona główna 7code">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          {cta && (
            <Link href={cta.href} className={cx(btn.pill, "h-9 px-3.5 text-[13px]")}>
              <Plus size={15} /> {cta.label}
            </Link>
          )}
          <button onClick={() => setOpen(true)} className={btn.icon} aria-label="Otwórz menu" aria-expanded={open}>
            <Menu size={18} />
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu panelu">
          <button className="absolute inset-0 motion-safe:animate-[backdrop-in_.25s_ease-out_both] bg-black/60 backdrop-blur-sm" aria-label="Zamknij menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(20rem,86vw)] motion-safe:animate-[slide-in-right_.35s_var(--ease-out-soft)_both] flex-col border-l border-line bg-bg p-5">
            <div className="mb-6 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">{area}</span>
              <button onClick={() => setOpen(false)} className={btn.icon} aria-label="Zamknij menu">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 pl-3">{links}</div>
            {bottom}
          </div>
        </div>
      )}

      <main id="tresc" className="min-w-0 px-4 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
