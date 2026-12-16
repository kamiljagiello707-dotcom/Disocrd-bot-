"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { cx } from "./ui";

/* Przycisk z potwierdzeniem w miejscu: pierwsze kliknięcie pyta, drugie wysyła formularz. */
export function ConfirmSubmit({ children, confirm = "Na pewno?", className }: { children: React.ReactNode; confirm?: string; className?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type={armed ? "submit" : "button"}
      onClick={() => !armed && setArmed(true)}
      disabled={pending}
      className={cx(className, armed && "border-fg bg-fg text-ink hover:bg-white")}
    >
      {pending ? <LoaderCircle size={15} className="motion-safe:animate-spin" /> : armed ? confirm : children}
    </button>
  );
}

/* Zwykły przycisk wysyłki z kółkiem ładowania. */
export function Submit({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={className}>
      {pending && <LoaderCircle size={15} className="motion-safe:animate-spin" />}
      {children}
    </button>
  );
}
