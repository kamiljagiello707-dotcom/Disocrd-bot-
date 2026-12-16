import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AtSign, CircleCheck, Mail } from "lucide-react";
import { setStatus } from "@/actions/admin";
import { AutoRefresh } from "@/components/auto-refresh";
import { MessageForm } from "@/components/message-form";
import { OrderDescription, OrderDetails } from "@/components/order-details";
import { OrderStepper, StatusBadge } from "@/components/order-bits";
import { Page } from "@/components/page";
import { PriceForm } from "@/components/price-form";
import { Thread } from "@/components/thread";
import { card, cx } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrder, markSeen, orderEvents } from "@/lib/data";
import { date, orderNo } from "@/lib/format";
import { allStatuses, statusName } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const o = getOrder(Number(id));
  return { title: o ? `${orderNo(o.number)} ${o.title}` : "Zamówienie" };
}

export default async function AdminOrder({ params }: Props) {
  const { id } = await params;
  const me = await requireAdmin();
  const order = getOrder(Number(id));
  if (!order) notFound();
  markSeen(order.id, "admin");
  const events = orderEvents(order.id);
  const clientOrders = (db().prepare("SELECT COUNT(*) c FROM orders WHERE user_id = ?").get(order.user_id) as { c: number }).c;

  return (
    <Page>
      <AutoRefresh />
      <Link href="/admin/zamowienia" className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" /> Zamówienia
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm text-dim">{orderNo(order.number)}</span>
          <StatusBadge status={order.status} />
          <span className="text-[13px] text-dim">złożone {date(order.created_at)}</span>
        </div>
        <h1 className="mt-3 text-[clamp(1.75rem,3.6vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">{order.title}</h1>
      </header>

      <div className={cx(card, "mt-8 p-5 sm:p-6")}>
        <OrderStepper status={order.status} />
        <form action={setStatus} className="mt-6 flex flex-wrap gap-1.5 border-t border-line pt-5">
          <input type="hidden" name="orderId" value={order.id} />
          <span className="mr-2 self-center text-[12.5px] text-muted">Zmień status:</span>
          {allStatuses.map((s) => (
            <button
              key={s}
              name="status"
              value={s}
              disabled={s === order.status}
              className={cx(
                "h-8 rounded-full border px-3 text-[12.5px] transition-colors duration-200",
                s === order.status ? "border-fg bg-fg font-medium text-ink" : "border-line text-muted hover:border-line-strong hover:text-fg",
                s === "anulowane" && s !== order.status && "border-dashed",
              )}
            >
              {statusName(s)}
            </button>
          ))}
        </form>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-4 max-lg:order-2">
          <OrderDescription order={order} />
          <section className={cx(card, "p-4 sm:p-6")} aria-labelledby="rozmowa">
            <h2 id="rozmowa" className="mb-6 font-mono text-[11px] uppercase tracking-[0.16em] text-dim">
              Rozmowa z klientem
            </h2>
            <Thread events={events} viewerId={me.id} />
            <div className="mt-8">
              <MessageForm orderId={order.id} placeholder="Odpowiedz klientowi (dostanie maila)…" />
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          <div className={cx(card, "p-5")}>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">Klient</h2>
            <p className="mt-3 font-medium">{order.user_name || order.email!.split("@")[0]}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href={`mailto:${order.email}`} className="inline-flex items-center gap-2 text-muted transition-colors hover:text-fg">
                  <Mail size={14} /> {order.email}
                </a>
              </li>
              {order.discord && (
                <li className="inline-flex items-center gap-2 text-muted">
                  <AtSign size={14} /> {order.discord}
                </li>
              )}
            </ul>
            <p className="mt-3 text-[12.5px] text-dim">
              {clientOrders} {clientOrders === 1 ? "zamówienie" : "zamówień"} łącznie
            </p>
          </div>

          <div className={cx(card, "p-5")}>
            <h2 className="mb-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-dim">
              Wycena
              {order.price_accepted_at && (
                <span className="inline-flex items-center gap-1 normal-case tracking-normal text-fg/80">
                  <CircleCheck size={13} /> zaakceptowana
                </span>
              )}
            </h2>
            <PriceForm orderId={order.id} price={order.price} note={order.price_note} accepted={!!order.price_accepted_at} />
          </div>

          <OrderDetails order={order} />
        </aside>
      </div>
    </Page>
  );
}
