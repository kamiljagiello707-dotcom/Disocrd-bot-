import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck, Clock, Receipt } from "lucide-react";
import { acceptPrice, cancelOrder } from "@/actions/orders";
import { AutoRefresh } from "@/components/auto-refresh";
import { ConfirmSubmit, Submit } from "@/components/confirm-submit";
import { MessageForm } from "@/components/message-form";
import { OrderDescription, OrderDetails } from "@/components/order-details";
import { OrderStepper, StatusBadge } from "@/components/order-bits";
import { Page } from "@/components/page";
import { Thread } from "@/components/thread";
import { btn, card, cx } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getOrder, markSeen, orderEvents } from "@/lib/data";
import { date, orderNo, zl } from "@/lib/format";
import { site } from "@/lib/site";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ nowe?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Zamówienie ${id}` };
}

export default async function ClientOrder({ params, searchParams }: Props) {
  const [{ id }, { nowe }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/panel/zamowienia/${id}`);
  const order = getOrder(Number(id));
  if (!order || order.user_id !== user.id) notFound();
  markSeen(order.id, "client");
  const events = orderEvents(order.id);
  const canCancel = ["nowe", "wycena"].includes(order.status);
  const awaiting = order.status === "wycena" && order.price != null && !order.price_accepted_at;

  return (
    <Page>
      <AutoRefresh />
      <Link href="/panel" className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" /> Zamówienia
      </Link>

      {nowe && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-fg/30 bg-white/[0.04] p-4 motion-safe:animate-fade-up">
          <CircleCheck size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Zamówienie wysłane.</p>
            <p className="text-sm text-muted">Potwierdzenie jest na twoim mailu. Odpowiem {site.responseTime}, a wycenę zobaczysz tutaj.</p>
          </div>
        </div>
      )}

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm text-dim">{orderNo(order.number)}</span>
          <StatusBadge status={order.status} />
        </div>
        <h1 className="mt-3 text-[clamp(1.75rem,3.6vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">{order.title}</h1>
      </header>

      <div className={cx(card, "mt-8 p-5 sm:p-6")}>
        <OrderStepper status={order.status} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-4 max-lg:order-2">
          <OrderDescription order={order} />
          <section className={cx(card, "p-4 sm:p-6")} aria-labelledby="rozmowa">
            <div className="mb-6 flex items-center justify-between">
              <h2 id="rozmowa" className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">
                Rozmowa
              </h2>
              <span className="text-[12px] text-dim">odświeża się sama</span>
            </div>
            <Thread events={events} viewerId={user.id} />
            {order.status !== "anulowane" && (
              <div className="mt-8">
                <MessageForm orderId={order.id} placeholder="Pytanie, poprawka, plik do pobrania…" />
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          <div className={cx(card, "relative overflow-hidden p-5", awaiting && "border-fg/40")}>
            {awaiting && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_100%_0%,rgb(255_255_255/0.08),transparent)]" />}
            <h2 className="relative flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-dim">
              <Receipt size={13} /> Wycena
            </h2>
            {order.price != null ? (
              <div className="relative">
                <p className="mt-3 text-4xl font-semibold tracking-[-0.04em]">{zl(order.price)}</p>
                {order.price_note && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted">{order.price_note}</p>}
                {order.price_accepted_at ? (
                  <p className="mt-4 inline-flex items-center gap-2 text-sm text-fg/80">
                    <CircleCheck size={15} /> Zaakceptowana {date(order.price_accepted_at)}
                  </p>
                ) : awaiting ? (
                  <form action={acceptPrice} className="mt-5">
                    <input type="hidden" name="orderId" value={order.id} />
                    <Submit className={cx(btn.primary, "w-full")}>Akceptuję wycenę</Submit>
                    <p className="mt-2.5 text-center text-[12px] text-dim">Po akceptacji zaczynam pracę.</p>
                  </form>
                ) : null}
              </div>
            ) : (
              <div className="relative">
                <p className="mt-3 flex items-center gap-2 text-[15px]">
                  <Clock size={16} className="text-muted" /> W przygotowaniu
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {order.estimate_min != null ? (
                    <>
                      Szacunek z formularza: <span className="text-fg">{order.estimate_min}–{zl(order.estimate_max)}</span>.{" "}
                    </>
                  ) : null}
                  Dokładną kwotę dostaniesz tutaj i na mailu.
                </p>
              </div>
            )}
            {canCancel && (
              <form action={cancelOrder} className="relative mt-4 border-t border-line pt-4">
                <input type="hidden" name="orderId" value={order.id} />
                <ConfirmSubmit className={cx(btn.ghost, "w-full")} confirm="Kliknij jeszcze raz, by anulować">
                  Anuluj zamówienie
                </ConfirmSubmit>
              </form>
            )}
          </div>
          <OrderDetails order={order} />
        </aside>
      </div>
    </Page>
  );
}
