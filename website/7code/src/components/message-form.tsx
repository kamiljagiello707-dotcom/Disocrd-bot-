"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { sendMessage, type MessageState } from "@/actions/orders";
import { useToast } from "./toast";
import { cx } from "./ui";

export function MessageForm({ orderId, placeholder = "Napisz wiadomość…" }: { orderId: number; placeholder?: string }) {
  const [state, action, pending] = useActionState<MessageState, FormData>(sendMessage, {});
  const ref = useRef<HTMLFormElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      if (area.current) area.current.style.height = "";
    }
    if (state.error) toast(state.error, "error");
  }, [state, toast]);

  return (
    <form
      ref={ref}
      action={action}
      className="group relative rounded-2xl border border-line bg-card p-2 transition-[border-color,box-shadow] duration-200 focus-within:border-fg/40 focus-within:shadow-[0_0_0_4px_rgb(255_255_255/0.05)]"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor={`msg-${orderId}`} className="sr-only">
        Wiadomość
      </label>
      <textarea
        ref={area}
        id={`msg-${orderId}`}
        name="body"
        required
        rows={2}
        maxLength={4000}
        placeholder={placeholder}
        className="block max-h-64 min-h-14 w-full resize-none bg-transparent px-3 py-2 text-[15px] leading-relaxed placeholder:text-dim outline-none"
        onInput={(e) => {
          const t = e.currentTarget;
          t.style.height = "";
          t.style.height = Math.min(t.scrollHeight, 256) + "px";
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            ref.current?.requestSubmit();
          }
        }}
      />
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1">
        <span className="text-[12px] text-dim max-sm:hidden">Ctrl + Enter wysyła</span>
        <button
          disabled={pending}
          className={cx(
            "ml-auto inline-flex h-9 items-center gap-2 rounded-xl bg-fg pl-3.5 pr-3 text-[13px] font-medium text-ink transition-[transform,background-color] duration-200 hover:bg-white active:scale-95 disabled:opacity-60",
          )}
        >
          Wyślij {pending ? <LoaderCircle size={15} className="motion-safe:animate-spin" /> : <ArrowUp size={15} />}
        </button>
      </div>
    </form>
  );
}
