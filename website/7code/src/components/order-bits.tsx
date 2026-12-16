import { Check, X } from "lucide-react";
import { statuses, statusName } from "@/lib/site";
import { cx } from "./ui";

/* Statusy w czerni i bieli: różnią się wypełnieniem i kształtem kropki, nie kolorem,
   a nazwa zawsze stoi obok, więc nic nie zależy od samego wyglądu. */
const look: Record<string, string> = {
  nowe: "border-fg/70 text-fg",
  wycena: "border-line-strong text-fg",
  realizacja: "border-fg bg-fg text-ink",
  testy: "border-white/20 bg-white/[0.12] text-fg",
  gotowe: "border-line text-muted",
  anulowane: "border-dashed border-line-strong text-dim line-through decoration-1",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium whitespace-nowrap",
        look[status] ?? look.gotowe,
        className,
      )}
    >
      {status === "gotowe" ? (
        <Check size={12} strokeWidth={2.5} />
      ) : status === "anulowane" ? (
        <X size={12} strokeWidth={2.5} />
      ) : (
        <span className="relative grid size-1.5 place-items-center">
          {status === "nowe" && <span className="absolute size-1.5 rounded-full bg-current opacity-60 motion-safe:animate-ping" />}
          <span className={cx("size-1.5 rounded-full", status === "wycena" ? "border border-current" : "bg-current")} />
        </span>
      )}
      {statusName(status)}
    </span>
  );
}

export function statusIndex(status: string) {
  return statuses.findIndex((s) => s.id === status);
}

/* Cienki pasek postępu do list zamówień. */
export function MiniProgress({ status }: { status: string }) {
  const i = statusIndex(status);
  return (
    <div className="flex gap-1" aria-hidden>
      {statuses.map((s, k) => (
        <span
          key={s.id}
          className={cx("h-1 flex-1 rounded-full transition-colors duration-500", status === "anulowane" ? "bg-line" : k <= i ? "bg-fg" : "bg-line-strong/60")}
        />
      ))}
    </div>
  );
}

/* Pełny przebieg zamówienia: pięć etapów z opisem bieżącego. */
export function OrderStepper({ status }: { status: string }) {
  const i = statusIndex(status);
  const cancelled = status === "anulowane";
  return (
    <div>
      <ol className="grid grid-cols-5 gap-2" aria-label="Etapy zamówienia">
        {statuses.map((s, k) => {
          const done = !cancelled && k < i;
          const current = !cancelled && k === i;
          return (
            <li key={s.id} aria-current={current ? "step" : undefined} className="min-w-0">
              <div className="relative h-1 overflow-hidden rounded-full bg-line-strong/60">
                <span
                  className={cx(
                    "absolute inset-y-0 left-0 rounded-full bg-fg transition-[width] duration-700 ease-out-soft",
                    done ? "w-full" : current ? "w-1/2" : "w-0",
                  )}
                />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span
                  className={cx(
                    "grid size-5 shrink-0 place-items-center rounded-full border text-[10px] font-semibold",
                    done ? "border-fg bg-fg text-ink" : current ? "border-fg text-fg" : "border-line-strong text-dim",
                  )}
                >
                  {done ? <Check size={11} strokeWidth={3} /> : k + 1}
                </span>
                <span className={cx("truncate text-[13px]", current ? "font-medium text-fg" : done ? "text-fg/70" : "text-dim", "max-sm:hidden")}>{s.name}</span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">
        {cancelled ? (
          "Zamówienie zostało anulowane."
        ) : (
          <>
            <span className="font-medium text-fg sm:hidden">{statuses[i]?.name}. </span>
            {statuses[i]?.desc}
          </>
        )}
      </p>
    </div>
  );
}
