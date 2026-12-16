"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Check, X } from "lucide-react";

type Toast = { id: number; text: string; kind: "ok" | "error" };
const Ctx = createContext<(text: string, kind?: Toast["kind"]) => void>(() => {});

export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, text, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 3600);
  }, []);
  return (
    <Ctx value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div
            key={t.id}
            className="glass pointer-events-auto flex motion-safe:animate-[toast-in_.35s_var(--ease-out-soft)_both] items-center gap-2.5 rounded-full border border-line-strong py-2 pl-2.5 pr-4 text-sm shadow-[0_24px_48px_-12px_rgb(0_0_0/0.7)]"
          >
            <span className={t.kind === "ok" ? "grid size-6 place-items-center rounded-full bg-fg text-ink" : "grid size-6 place-items-center rounded-full border border-fg"}>
              {t.kind === "ok" ? <Check size={14} strokeWidth={2.6} /> : <X size={13} strokeWidth={2.6} />}
            </span>
            {t.text}
          </div>
        ))}
      </div>
    </Ctx>
  );
}
