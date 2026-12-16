import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MessagesSquare, Plus, Receipt } from "lucide-react";
import { Page } from "@/components/page";
import { MiniProgress, StatusBadge } from "@/components/order-bits";
import { btn, card, cx, eyebrow } from "@/components/ui";
import { displayName, requireUser } from "@/lib/auth";
import { ordersForUser } from "@/lib/data";
import { ago, orderNo, zl } from "@/lib/format";
import { botTypes } from "@/lib/site";

export const metadata: Metadata = { title: "Zamówienia" };

export default async function PanelHome() {
  const user = await requireUser("/panel");
  const orders = ordersForUser(user.id);
  const active = orders.filter((o) => ["nowe", "wycena", "realizacja", "testy"].includes(o.status));
  const waiting = orders.filter((o) => o.status === "wycena" && o.price != null && !o.price_accepted_at);
  const done = orders.filter((o) => o.status === "gotowe");
  const hour = new Date().getHours();
  const hello = hour < 5 || hour >= 18 ? "Dobry wieczór" : "Cześć";

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={eyebrow}>Panel klienta</p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            {hello}, <span className="fancy text-[1.1em] text-muted">{displayName(user)}.</span>
          </h1>
        </div>
        <Link href="/zamow" className={cx(btn.secondary, "max-lg:hidden")}>
          <Plus size={16} /> Nowe zamówienie
        </Link>
      </div>

      <dl className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {[
          { label: "W toku", value: active.length },
          { label: "Czeka na ciebie", value: waiting.length },
          { label: "Gotowe", value: done.length },
        ].map((s) => (
          <div key={s.label} className="flex flex-col justify-between bg-card px-4 py-5 sm:px-6">
            <dt className="text-[13px] text-muted">{s.label}</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      {waiting.map((o) => (
        <Link
          key={o.id}
          href={`/panel/zamowienia/${o.id}`}
          className="group mt-4 flex items-center gap-4 rounded-2xl border border-fg/30 bg-[linear-gradient(110deg,rgb(255_255_255/0.07),transparent_60%)] p-4 transition-colors duration-300 hover:border-fg/60 sm:p-5"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fg text-ink">
            <Receipt size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Wycena czeka na akceptację</p>
            <p className="truncate text-sm text-muted">
              {orderNo(o.number)} · {o.title} · <span className="text-fg">{zl(o.price)}</span>
            </p>
          </div>
          <ArrowRight size={18} className="shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
        </Link>
      ))}

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-[-0.02em]">Twoje zamówienia</h2>
        {orders.length === 0 ? (
          <div className={cx(card, "relative mt-5 overflow-hidden px-6 py-16 text-center")}>
            <div aria-hidden className="dot-grid absolute inset-0 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
            <div className="relative">
              <p className="fancy text-5xl text-muted">Pusto.</p>
              <p className="mx-auto mt-3 max-w-[26rem] text-muted">Nie masz jeszcze zamówień. Opisz bota, a wycena pojawi się tutaj.</p>
              <Link href="/zamow" className={cx(btn.primary, "mt-7")}>
                Zamów pierwszego bota <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-5 space-y-2">
            {orders.map((o) => {
              const type = botTypes.find((b) => b.id === o.bot_type)?.name ?? o.bot_type;
              return (
                <li key={o.id}>
                  <Link
                    href={`/panel/zamowienia/${o.id}`}
                    className={cx(card, "group grid gap-4 p-4 transition-colors duration-300 hover:border-line-strong hover:bg-card-hover sm:grid-cols-[1fr_auto] sm:items-center sm:p-5")}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[12px] text-dim">{orderNo(o.number)}</span>
                        <StatusBadge status={o.status} />
                        {!!o.unread && (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-fg">
                            <MessagesSquare size={13} /> {o.unread} {o.unread === 1 ? "nowa" : "nowe"}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 truncate text-[1.0625rem] font-medium">{o.title}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {type} · zaktualizowane {ago(o.last_event_at ?? o.updated_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-5 sm:w-64">
                      <div className="flex-1">
                        <MiniProgress status={o.status} />
                        <p className="mt-2 text-right text-[13px] tabular">
                          {o.price != null ? (
                            <span className="text-fg">{zl(o.price)}</span>
                          ) : o.estimate_min != null ? (
                            <span className="text-muted">
                              ~{o.estimate_min}–{zl(o.estimate_max)}
                            </span>
                          ) : (
                            <span className="text-dim">do wyceny</span>
                          )}
                        </p>
                      </div>
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-out-soft group-hover:rotate-45 group-hover:border-fg group-hover:bg-fg group-hover:text-ink">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Page>
  );
}
