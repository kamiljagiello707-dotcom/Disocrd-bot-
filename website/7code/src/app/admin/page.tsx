import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CircleDot, Flag, MessageSquare, Receipt } from "lucide-react";
import { OrdersChart } from "@/components/orders-chart";
import { StatusBadge } from "@/components/order-bits";
import { Page } from "@/components/page";
import { card, cx, eyebrow } from "@/components/ui";
import { adminStats, allOrders, recentActivity } from "@/lib/data";
import { ago, orderNo, zl } from "@/lib/format";
import { allStatuses, statusName } from "@/lib/site";
import { mailConfigured } from "@/lib/mail";

export const metadata: Metadata = { title: "Pulpit" };

const kindIcon = { created: Flag, message: MessageSquare, status: CircleDot, price: Receipt, accepted: BadgeCheck } as const;

export default async function AdminHome() {
  const s = adminStats();
  const activity = recentActivity(10);
  const attention = allOrders({ status: "aktywne" })
    .filter((o) => o.status === "nowe" || (o.unread ?? 0) > 0)
    .slice(0, 6);
  const byStatus = allStatuses.map((id) => ({ id, c: s.byStatus.find((b) => b.status === id)?.c ?? 0 }));
  const maxStatus = Math.max(1, ...byStatus.map((b) => b.c));
  const total = byStatus.reduce((a, b) => a + b.c, 0);
  const monthTotal = s.perDay.reduce((a, d) => a + d.count, 0);

  const tiles = [
    { label: "Nowe zamówienia", value: String(s.newOrders), hint: "czekają na odpowiedź" },
    { label: "W toku", value: String(s.active), hint: "wycena, realizacja, testy" },
    { label: "Przychód", value: zl(s.revenue), hint: "zaakceptowane wyceny" },
    { label: "W toku do zapłaty", value: zl(s.pipeline), hint: "wyceny w otwartych zamówieniach" },
  ];

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrow}>Admin</p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            Pulpit<span className="fancy text-muted">.</span>
          </h1>
        </div>
        {!mailConfigured() && (
          <p className="rounded-full border border-dashed border-line-strong px-3.5 py-1.5 text-[12.5px] text-muted">
            SMTP nie jest ustawione: maile lądują w konsoli serwera
          </p>
        )}
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="bg-card p-5 sm:p-6">
            <dt className="text-[13px] text-muted">{t.label}</dt>
            <dd className="mt-1.5 truncate text-[clamp(1.6rem,3vw,2.25rem)] font-semibold tracking-[-0.04em]">{t.value}</dd>
            <dd className="mt-1 text-[12px] text-dim">{t.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className={cx(card, "p-5 sm:p-6")} aria-labelledby="wykres">
          <div className="mb-8 flex items-baseline justify-between gap-4">
            <h2 id="wykres" className="font-medium">
              Zamówienia dziennie
            </h2>
            <p className="text-[13px] text-muted">
              ostatnie 30 dni · <span className="text-fg">{monthTotal}</span> razem
            </p>
          </div>
          <OrdersChart data={s.perDay} />
        </section>

        <section className={cx(card, "p-5 sm:p-6")} aria-labelledby="statusy">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 id="statusy" className="font-medium">
              Według statusu
            </h2>
            <p className="text-[13px] text-muted">{total} wszystkich</p>
          </div>
          <ul className="space-y-3.5">
            {byStatus.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/zamowienia?status=${b.id}`} className="group grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 text-sm">
                  <span className="text-muted transition-colors group-hover:text-fg">{statusName(b.id)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                    <span className="block h-full rounded-full bg-fg/80 transition-colors group-hover:bg-fg" style={{ width: `${(b.c / maxStatus) * 100}%` }} />
                  </span>
                  <span className="text-right tabular">{b.c}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5 text-sm">
            <div>
              <p className="text-[12.5px] text-muted">Klienci</p>
              <p className="mt-0.5 text-xl font-semibold">{s.users}</p>
            </div>
            <div>
              <p className="text-[12.5px] text-muted">Zamówienia (30 dni)</p>
              <p className="mt-0.5 text-xl font-semibold">{s.ordersMonth}</p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className={cx(card, "p-5 sm:p-6")} aria-labelledby="uwaga">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="uwaga" className="font-medium">
              Wymaga odpowiedzi
            </h2>
            <Link href="/admin/zamowienia" className="group inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
              Wszystkie <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          {attention.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">Wszystko ogarnięte.</p>
          ) : (
            <ul className="-mx-2">
              {attention.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/zamowienia/${o.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]">
                    <span className="font-mono text-[12px] text-dim">{orderNo(o.number)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{o.title}</span>
                    {!!o.unread && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-fg px-1.5 text-[10.5px] font-semibold text-ink">{o.unread}</span>}
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cx(card, "p-5 sm:p-6")} aria-labelledby="aktywnosc">
          <h2 id="aktywnosc" className="mb-4 font-medium">
            Ostatnia aktywność
          </h2>
          {activity.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">Jeszcze cisza.</p>
          ) : (
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-line">
              {activity.map((a, i) => {
                const Icon = kindIcon[a.kind as keyof typeof kindIcon] ?? CircleDot;
                const meta = JSON.parse(a.meta || "{}") as { to?: string; price?: number };
                const who = a.role === "admin" ? "Ty" : a.name || a.email?.split("@")[0] || "Klient";
                const what =
                  a.kind === "created"
                    ? "złożył(a) zamówienie"
                    : a.kind === "message"
                      ? "napisał(a)"
                      : a.kind === "status"
                        ? `zmienił(a) status na „${statusName(meta.to ?? "")}”`
                        : a.kind === "price"
                          ? `wycenił(a) na ${zl(meta.price)}`
                          : `zaakceptował(a) ${zl(meta.price)}`;
                return (
                  <li key={i} className="relative flex gap-3">
                    <span className="relative grid size-7 shrink-0 place-items-center rounded-full border border-line bg-card text-muted">
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-[13.5px]">
                        <span className="font-medium">{who}</span> <span className="text-muted">{what}</span>{" "}
                        <Link href={`/admin/zamowienia/${a.order_id}`} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
                          {orderNo(a.number)}
                        </Link>
                      </p>
                      {a.kind === "message" && a.body && <p className="mt-1 line-clamp-2 text-[13px] text-dim">{a.body}</p>}
                      <p className="mt-0.5 text-[12px] text-dim">{ago(a.created_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </Page>
  );
}
