"use client";

import { useActionState, useEffect } from "react";
import { LoaderCircle } from "lucide-react";
import { setPrice, type PriceState } from "@/actions/admin";
import { useToast } from "./toast";
import { btn, cx, field, label } from "./ui";

export function PriceForm({ orderId, price, note, accepted }: { orderId: number; price: number | null; note: string | null; accepted: boolean }) {
  const [state, action, pending] = useActionState<PriceState, FormData>(setPrice, {});
  const toast = useToast();
  useEffect(() => {
    if (state.ok) toast("Wycena wysłana do klienta");
    if (state.error) toast(state.error, "error");
  }, [state, toast]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label htmlFor="price" className={label}>
          Kwota
        </label>
        <div className="relative">
          <input id="price" name="price" inputMode="numeric" defaultValue={price ?? ""} required placeholder="np. 350" className={cx(field, "pr-12 text-lg font-semibold")} />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">zł</span>
        </div>
      </div>
      <div>
        <label htmlFor="note" className={label}>
          Co obejmuje (widzi klient)
        </label>
        <textarea id="note" name="note" rows={4} maxLength={1500} defaultValue={note ?? ""} placeholder="Zakres, termin, co jest w cenie…" className={cx(field, "resize-y")} />
      </div>
      {accepted && <p className="text-[12px] text-dim">Klient już zaakceptował. Nowa kwota wymaga ponownej akceptacji.</p>}
      <button disabled={pending} className={cx(btn.primary, "w-full")}>
        {pending && <LoaderCircle size={15} className="motion-safe:animate-spin" />}
        {price != null ? "Zaktualizuj wycenę" : "Wyślij wycenę"}
      </button>
    </form>
  );
}
