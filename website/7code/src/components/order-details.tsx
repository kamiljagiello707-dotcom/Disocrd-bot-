import { Check } from "lucide-react";
import type { Order } from "@/lib/data";
import { date, zl } from "@/lib/format";
import { botTypes, budgets, deadlines, features, serverSizes } from "@/lib/site";
import { card, cx } from "./ui";

const nameOf = (list: { id: string; name: string }[], id: string | null) => (id ? list.find((x) => x.id === id)?.name ?? id : null);

/* Karta „co zostało zamówione”, wspólna dla klienta i admina. */
export function OrderDetails({ order }: { order: Order }) {
  const rows: [string, React.ReactNode][] = [
    ["Typ", nameOf(botTypes, order.bot_type)],
    ["Budżet", nameOf(budgets, order.budget)],
    ["Termin", nameOf(deadlines, order.deadline)],
    ["Serwer", nameOf(serverSizes, order.server_size)],
    ["Hosting 24/7", order.hosting ? "Tak" : "Nie"],
    ["Discord", order.discord],
    ["Szacunek", order.estimate_min != null ? `${order.estimate_min}–${zl(order.estimate_max)}` : "do wyceny"],
    ["Złożone", date(order.created_at)],
  ];
  const feats = order.features.map((id) => features.find((f) => f.id === id)?.name ?? id);
  return (
    <div className={cx(card, "p-5")}>
      <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">Szczegóły</h2>
      <dl className="mt-4 divide-y divide-line text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 truncate text-right">{v}</dd>
            </div>
          ))}
      </dl>
      {feats.length > 0 && (
        <>
          <h3 className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-dim">Funkcje</h3>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {feats.map((f) => (
              <li key={f} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12.5px]">
                <Check size={12} className="text-muted" /> {f}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function OrderDescription({ order }: { order: Order }) {
  return (
    <div className={cx(card, "p-5 sm:p-6")}>
      <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">Opis</h2>
      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-fg/85">{order.description}</p>
    </div>
  );
}
