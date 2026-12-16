import { BadgeCheck, CircleDot, Flag, Receipt } from "lucide-react";
import type { OrderEvent } from "@/lib/data";
import { dateTime, initials, zl } from "@/lib/format";
import { statusName } from "@/lib/site";
import { cx } from "./ui";

/* Historia zamówienia: wiadomości jako dymki, zmiany statusu i wyceny jako cienkie wpisy pośrodku. */
export function Thread({ events, viewerId }: { events: OrderEvent[]; viewerId: number }) {
  return (
    <ol className="space-y-5" aria-label="Historia zamówienia">
      {events.map((e) => {
        if (e.kind === "message") {
          const mine = e.author_id === viewerId;
          const who = e.author_role === "admin" ? "7code" : e.author_name || e.author_email?.split("@")[0] || "Klient";
          return (
            <li key={e.id} className={cx("flex gap-3", mine && "flex-row-reverse")}>
              <span
                className={cx(
                  "mt-5 grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                  e.author_role === "admin" ? "bg-fg text-ink" : "border border-line-strong text-fg",
                )}
                aria-hidden
              >
                {e.author_role === "admin" ? <span className="fancy text-[15px]">7</span> : initials(who)}
              </span>
              <div className={cx("flex min-w-0 max-w-[min(36rem,85%)] flex-col", mine && "items-end")}>
                <p className="mb-1.5 px-1 text-[12px] text-dim">
                  <span className="font-medium text-muted">{mine ? "Ty" : who}</span> · <time dateTime={new Date(e.created_at).toISOString()}>{dateTime(e.created_at)}</time>
                </p>
                <div
                  className={cx(
                    "whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[14.5px] leading-relaxed",
                    mine ? "rounded-tr-md bg-fg text-ink" : "rounded-tl-md border border-line bg-raise text-fg",
                  )}
                >
                  {e.body}
                </div>
              </div>
            </li>
          );
        }
        const meta = e.meta as { from?: string; to?: string; price?: number; note?: string };
        let Icon = CircleDot;
        let text: React.ReactNode = null;
        if (e.kind === "created") {
          Icon = Flag;
          text = "Zamówienie złożone";
        } else if (e.kind === "status") {
          text = (
            <>
              Status: <s className="text-dim">{statusName(meta.from ?? "")}</s> → <span className="text-fg">{statusName(meta.to ?? "")}</span>
            </>
          );
        } else if (e.kind === "price") {
          Icon = Receipt;
          text = (
            <>
              Wycena: <span className="font-medium text-fg">{zl(meta.price)}</span>
            </>
          );
        } else if (e.kind === "accepted") {
          Icon = BadgeCheck;
          text = (
            <>
              Wycena zaakceptowana · <span className="text-fg">{zl(meta.price)}</span>
            </>
          );
        }
        return (
          <li key={e.id} className="flex flex-col items-center gap-2 py-1 text-center">
            <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-line bg-card px-3.5 py-1.5 text-[12.5px] text-muted">
              <Icon size={13} className="text-fg/70" />
              {text}
              <span className="text-dim">· {dateTime(e.created_at)}</span>
            </p>
            {e.kind === "price" && meta.note && <p className="max-w-[30rem] whitespace-pre-wrap text-[13px] leading-relaxed text-muted">{meta.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
