import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { MiniProgress, StatusBadge } from "@/components/order-bits";
import { Page } from "@/components/page";
import { card, cx, eyebrow, field } from "@/components/ui";
import { allOrders } from "@/lib/data";
import { ago, orderNo, zl } from "@/lib/format";
import { allStatuses, botTypes, statusName } from "@/lib/site";

export const metadata: Metadata = { title: "Zamówienia" };

const filters = ["aktywne", ...allStatuses, "wszystkie"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = filters.includes(sp.status ?? "") ? sp.status! : "aktywne";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const orders = allOrders({ status, q });
  const href = (s: string) => `/admin/zamowienia?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <Page>
      <p className={eyebrow}>Admin</p>
      <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
        Zamówienia<span className="fancy text-muted">.</span>
      </h1>

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filtr statusu" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {filters.map((f) => (
            <Link
              key={f}
              href={href(f)}
              aria-current={f === status ? "page" : undefined}
              className={cx(
                "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] transition-colors duration-200",
                f === status ? "border-fg bg-fg font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {f === "aktywne" ? "Otwarte" : f === "wszystkie" ? "Wszystkie" : statusName(f)}
            </Link>
          ))}
        </nav>
        <form className="relative lg:w-72" role="search">
          <input type="hidden" name="status" value={status} />
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" />
          <label htmlFor="q" className="sr-only">
            Szukaj
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Tytuł, e-mail, nr…" className={cx(field, "h-10 py-0 pl-10 text-sm")} />
        </form>
      </div>

      {orders.length === 0 ? (
        <p className={cx(card, "mt-6 py-16 text-center text-muted")}>{q ? `Nic nie pasuje do „${q}”.` : "Brak zamówień w tym widoku."}</p>
      ) : (
        <div className={cx(card, "mt-6 overflow-hidden")}>
          <div className="hidden grid-cols-[4.5rem_1fr_9rem_8rem_7rem_6.5rem] gap-4 border-b border-line px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim lg:grid">
            <span>Nr</span>
            <span>Zamówienie</span>
            <span>Status</span>
            <span>Postęp</span>
            <span className="text-right">Kwota</span>
            <span className="text-right">Ruch</span>
          </div>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/zamowienia/${o.id}`}
                  className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 px-5 py-4 transition-colors duration-200 hover:bg-white/[0.03] lg:grid-cols-[4.5rem_1fr_9rem_8rem_7rem_6.5rem] lg:items-center"
                >
                  <span className="font-mono text-[12.5px] text-dim max-lg:order-1">
                    {orderNo(o.number)}
                    {!!o.unread && <span className="ml-2 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-fg px-1 align-middle text-[10px] font-semibold text-ink">{o.unread}</span>}
                  </span>
                  <span className="col-span-2 min-w-0 max-lg:order-3 lg:col-span-1">
                    <span className="block truncate font-medium">{o.title}</span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {o.user_name || o.email} · {botTypes.find((b) => b.id === o.bot_type)?.name ?? o.bot_type}
                    </span>
                  </span>
                  <span className="max-lg:order-2 max-lg:justify-self-end">
                    <StatusBadge status={o.status} />
                  </span>
                  <span className="max-lg:hidden">
                    <MiniProgress status={o.status} />
                  </span>
                  <span className="text-right text-sm tabular max-lg:hidden">
                    {o.price != null ? zl(o.price) : <span className="text-dim">{o.estimate_min != null ? `~${zl(o.estimate_min)}` : "—"}</span>}
                  </span>
                  <span className="text-right text-[12.5px] text-muted max-lg:hidden">{ago(o.last_event_at ?? o.updated_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[12px] text-dim">{orders.length} {orders.length === 1 ? "zamówienie" : "zamówień"} w widoku</p>
    </Page>
  );
}
