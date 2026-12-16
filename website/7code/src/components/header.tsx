"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { btn, cx } from "./ui";

const links = [
  { href: "/#uslugi", label: "Usługi" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/#proces", label: "Proces" },
  { href: "/#cennik", label: "Cennik" },
  { href: "/#faq", label: "FAQ" },
];

type HeaderUser = { initials: string; name: string; admin: boolean } | null;

export function Header({ user }: { user: HeaderUser }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 16);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const active = (href: string) => !href.includes("#") && pathname.startsWith(href);

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4"
    >
      <div
        className={cx(
          "glass pointer-events-auto w-full overflow-hidden rounded-[28px] border transition-[max-width,border-color,box-shadow] duration-500 ease-out-soft",
          scrolled ? "max-w-[64rem] border-line-strong shadow-[0_24px_60px_-24px_rgb(0_0_0/0.9)]" : "max-w-[76rem] border-line",
        )}
      >
        <div className="flex h-14 items-center gap-3 pl-4 pr-2 sm:pl-5">
          <Link href="/" aria-label="7code, strona główna" className="shrink-0 rounded-md" onClick={() => setOpen(false)}>
            <Logo />
          </Link>

          <nav aria-label="Menu" className="mx-auto hidden lg:block">
            <ul className="flex items-center gap-0.5 text-sm font-medium">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={cx(
                      "block rounded-full px-3.5 py-2 transition-colors duration-300",
                      active(l.href) ? "bg-white/[0.08] text-fg" : "text-muted hover:bg-white/[0.06] hover:text-fg",
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            {user ? (
              <Link
                href={user.admin ? "/admin" : "/panel"}
                className="group hidden h-10 items-center gap-2 rounded-full border border-line bg-bg pl-1 pr-3.5 text-sm font-medium transition-colors hover:border-line-strong sm:inline-flex"
              >
                <span className="grid size-8 place-items-center rounded-full bg-raise font-mono text-[11px] text-fg ring-1 ring-line-strong">
                  {user.initials}
                </span>
                {user.admin ? "Admin" : "Panel"}
              </Link>
            ) : (
              <Link href="/logowanie" className="hidden h-10 items-center rounded-full px-3.5 text-sm font-medium text-muted transition-colors hover:text-fg sm:inline-flex">
                Zaloguj
              </Link>
            )}
            <Link href="/zamow" className={cx(btn.pill, "group hidden sm:inline-flex")}>
              Zamów bota
              <ArrowUpRight size={15} className="transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
              className="grid size-10 place-items-center rounded-full text-fg transition-colors hover:bg-white/[0.06] lg:hidden"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
              <span className="sr-only">{open ? "Zamknij menu" : "Otwórz menu"}</span>
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-menu" aria-label="Menu mobilne" className="motion-safe:animate-[sheet-in_.35s_var(--ease-out-soft)_both] border-t border-line px-3 pb-3 pt-2 lg:hidden">
            <ul className="grid">
              {links.map((l, i) => (
                <li key={l.href} className="motion-safe:animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-3.5 text-[1.0625rem] font-medium hover:bg-white/[0.05]">
                    {l.label}
                    <ArrowUpRight size={16} className="text-dim" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link href={user ? (user.admin ? "/admin" : "/panel") : "/logowanie"} onClick={() => setOpen(false)} className={btn.secondary}>
                {user ? "Mój panel" : "Zaloguj"}
              </Link>
              <Link href="/zamow" onClick={() => setOpen(false)} className={btn.primary}>
                Zamów bota
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
