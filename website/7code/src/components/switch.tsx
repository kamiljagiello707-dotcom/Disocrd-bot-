"use client";

import { cx } from "./ui";

/* Przełącznik wł./wył. Owiń go w <label>, żeby cały wiersz był klikalny. */
export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <span className="relative inline-flex shrink-0">
      <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={cx("h-7 w-12 rounded-full border transition-colors duration-300 peer-focus-visible:outline-2 peer-focus-visible:outline-fg", on ? "border-fg bg-fg" : "border-line-strong bg-bg")} />
      <span className={cx("absolute top-1 size-5 rounded-full transition-all duration-300 ease-spring", on ? "left-6 bg-ink" : "left-1 bg-muted")} />
    </span>
  );
}
