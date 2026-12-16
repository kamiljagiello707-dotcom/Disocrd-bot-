"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/* Odświeża dane strony co kilka sekund, ale tylko gdy karta jest widoczna,
   i od razu po powrocie do karty. Nowe wiadomości pojawiają się bez przeładowania. */
export function AutoRefresh({ every = 15 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      clearInterval(t);
      t = setInterval(() => document.visibilityState === "visible" && router.refresh(), every * 1000);
    };
    const onVis = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
        start();
      } else clearInterval(t);
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [router, every]);
  return null;
}
