"use client";

import Link from "next/link";
import { startTransition, useState, ViewTransition } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/lib/data";
import { ProjectCover } from "./project-cover";
import { card, cx } from "./ui";

type Item = Pick<Project, "id" | "slug" | "title" | "category" | "summary" | "cover" | "year" | "tags">;

/* Siatka portfolio z filtrem kategorii. Zmiana filtra idzie przez startTransition,
   więc karty wjeżdżają i znikają przez View Transitions, a reszta płynnie się przesuwa. */
export function PortfolioGrid({ items, initial }: { items: Item[]; initial: string }) {
  const cats = ["Wszystkie", ...Array.from(new Set(items.map((p) => p.category)))];
  const [cat, setCat] = useState(cats.includes(initial) ? initial : "Wszystkie");
  const shown = cat === "Wszystkie" ? items : items.filter((p) => p.category === cat);

  function pick(c: string) {
    startTransition(() => setCat(c));
    const url = new URL(window.location.href);
    if (c === "Wszystkie") url.searchParams.delete("kategoria");
    else url.searchParams.set("kategoria", c);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div role="tablist" aria-label="Kategorie" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {cats.map((c) => {
          const active = c === cat;
          const count = c === "Wszystkie" ? items.length : items.filter((p) => p.category === c).length;
          return (
            <button
              key={c}
              role="tab"
              aria-selected={active}
              onClick={() => pick(c)}
              className={cx(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color] duration-300",
                active ? "border-fg bg-fg text-ink" : "border-line text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {c}
              <span className={cx("font-mono text-[11px] tabular", active ? "text-ink/60" : "text-dim")}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <ViewTransition key={p.slug} enter="card-in" exit="card-out" default="none">
            <Link href={`/portfolio/${p.slug}`} className={cx(card, "group flex flex-col overflow-hidden p-2 transition-colors duration-500 hover:border-line-strong")}>
              <ViewTransition name={`project-${p.slug}`} share="morph" default="none">
                <ProjectCover project={p} className="aspect-[4/3] rounded-xl" />
              </ViewTransition>
              <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-[-0.02em]">{p.title}</h2>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-out-soft group-hover:rotate-45 group-hover:border-fg group-hover:bg-fg group-hover:text-ink">
                    <ArrowUpRight size={16} />
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{p.summary}</p>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                  {p.tags.slice(0, 3).map((t) => (
                    <span key={t} className="rounded-full border border-line px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          </ViewTransition>
        ))}
      </div>
      {shown.length === 0 && <p className="mt-10 text-muted">Brak projektów w tej kategorii.</p>}
    </>
  );
}
