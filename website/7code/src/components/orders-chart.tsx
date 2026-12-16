"use client";

import { useState } from "react";
import { cx } from "./ui";

const plural = (n: number) => (n === 1 ? "zamówienie" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "zamówienia" : "zamówień");

/* Kolumny: jedna seria, więc bez legendy. Słupki max 24 px, zaokrąglony tylko szczyt,
   2 px przerwy, siatka z cienkich linii. Najechanie lub fokus pokazuje dzień i liczbę,
   a pod wykresem jest tabela z tymi samymi danymi. */
export type DayPoint = { key: string; short: string; long: string; count: number };

/* Etykiety dat przychodzą gotowe z serwera, żeby strefa czasowa przeglądarki nie zmieniała dni. */
export function OrdersChart({ data }: { data: DayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(0, ...data.map((d) => d.count));
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const ticks = [top, top / 2, 0];
  const peak = max > 0 ? data.findLastIndex((d) => d.count === max) : -1;
  const total = data.reduce((s, d) => s + d.count, 0);
  const h = hover != null ? data[hover] : null;

  return (
    <figure className="m-0">
      <figcaption className="sr-only">
        Zamówienia dziennie przez ostatnie {data.length} dni, razem {total}.
      </figcaption>
      <div className="relative flex gap-3">
        {/* oś Y */}
        <div className="relative h-48 w-6 shrink-0 font-mono text-[11px] text-dim tabular" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative h-48 flex-1">
          {ticks.map((t) => (
            <div key={t} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${(1 - t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]" onPointerLeave={() => setHover(null)}>
            {data.map((d, i) => {
              const pct = (d.count / top) * 100;
              return (
                <button
                  key={d.key}
                  type="button"
                  aria-label={`${d.long}: ${d.count} ${plural(d.count)}`}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                >
                  <span
                    className={cx(
                      "relative block w-full max-w-6 rounded-t-[4px] transition-[background-color,height] duration-500 ease-out-soft",
                      d.count === 0 ? "h-px bg-line-strong" : hover === i ? "bg-white" : hover != null ? "bg-fg/55" : "bg-fg/85",
                      "group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-fg",
                    )}
                    style={d.count ? { height: `${pct}%` } : undefined}
                  >
                    {i === peak && hover == null && (
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[11px] text-fg tabular">{d.count}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {h && hover != null && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl border border-line-strong bg-raise/95 px-3 py-2 shadow-2xl shadow-black/60 backdrop-blur"
              style={{
                left: `${((hover + 0.5) / data.length) * 100}%`,
                bottom: `calc(${Math.min((h.count / top) * 100, 72)}% + 10px)`,
                transform: `translateX(${hover < 4 ? "-15%" : hover > data.length - 5 ? "-85%" : "-50%"})`,
              }}
            >
              <p className="text-base font-semibold leading-none">{h.count}</p>
              <p className="mt-1 text-[12px] text-muted">{h.long}</p>
            </div>
          )}
        </div>
      </div>
      {/* oś X */}
      <div className="ml-9 mt-2 flex justify-between font-mono text-[11px] text-dim" aria-hidden>
        <span>{data[0].short}</span>
        <span className="max-sm:hidden">{data[Math.floor(data.length / 2)].short}</span>
        <span>dziś</span>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer select-none text-[12.5px] text-muted transition-colors hover:text-fg">Pokaż dane w tabeli</summary>
        <div className="mt-3 max-h-56 overflow-auto rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-raise text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Dzień</th>
                <th className="px-3 py-2 text-right font-medium">Zamówienia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...data].reverse().map((d) => (
                <tr key={d.key}>
                  <td className="px-3 py-1.5">{d.long}</td>
                  <td className="px-3 py-1.5 text-right tabular">{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
