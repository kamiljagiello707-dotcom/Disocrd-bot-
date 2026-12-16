"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {}
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className="group inline-flex h-11 items-center gap-3 rounded-xl border border-dashed border-line-strong bg-card pl-4 pr-1.5 text-sm transition-colors hover:border-fg hover:bg-card-hover"
    >
      <span className="text-muted">{label}</span>
      <span className="font-mono font-medium tracking-wide">{value}</span>
      <span className="inline-flex h-8 min-w-[6.25rem] items-center justify-center gap-1.5 rounded-lg bg-bg px-3 text-xs font-medium">
        {done ? <Check size={13} /> : <Copy size={13} />}
        {done ? "Skopiowano" : "Kopiuj"}
      </span>
    </button>
  );
}
