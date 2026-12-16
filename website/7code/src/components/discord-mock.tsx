"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Hash, Lock, MessageSquare, Plus, ShieldCheck, Smile } from "lucide-react";
import { cx } from "./ui";

/* Animowana scena w stylu Discorda (czarno-biała): panel ticketów → menu → formularz → kanał ticketu.
   Pętla co ~13 s. Przy ograniczonym ruchu pokazuje od razu końcowy stan. */

const STEPS = [0, 1400, 2600, 3600, 6600, 7600, 9000, 13000];
const ANSWER = "Bot ticketów z panelem www";

export function DiscordMock() {
  const [stage, setStage] = useState(0);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // bez animacji: od razu stan końcowy
      timers.push(setTimeout(() => (setStage(6), setTyped(ANSWER)), 0));
      return () => timers.forEach(clearTimeout);
    }
    const run = () => {
      timers.forEach(clearTimeout);
      timers = STEPS.map((t, i) =>
        setTimeout(() => {
          if (i === STEPS.length - 1) return run();
          if (i === 0) setTyped("");
          setStage(i);
        }, t),
      );
      [...ANSWER].forEach((_, i) => timers.push(setTimeout(() => setTyped(ANSWER.slice(0, i + 1)), 3900 + i * 55)));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, []);

  const menuOpen = stage === 1 || stage === 2;
  const modal = stage === 3 || stage === 4;
  const ticket = stage >= 5;

  return (
    <div className="relative" aria-hidden>
      <div aria-hidden className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.07),transparent)] blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-line-strong bg-[#0b0b0b] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.95)]">
        {/* pasek okna */}
        <div className="flex h-10 items-center gap-2 border-b border-line px-4">
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="ml-3 font-mono text-[11px] text-dim">discord.com/channels/7code</span>
        </div>
        <div className="flex h-[25rem] sm:h-[27rem]">
          {/* serwery */}
          <div className="hidden w-[60px] shrink-0 flex-col items-center gap-2.5 border-r border-line bg-[#080808] py-3 sm:flex">
            <span className="grid size-10 place-items-center rounded-[14px] bg-fg font-semibold text-ink">
              <span className="fancy text-xl">7</span>
            </span>
            <span className="h-px w-6 bg-line-strong" />
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-10 rounded-full bg-raise" />
            ))}
            <span className="grid size-10 place-items-center rounded-full bg-raise text-muted">
              <Plus size={18} />
            </span>
          </div>
          {/* kanały */}
          <div className="hidden w-[168px] shrink-0 border-r border-line bg-[#090909] p-2.5 md:block">
            <p className="flex items-center justify-between px-1.5 pb-3 pt-1 text-[13px] font-semibold">
              Twój serwer <ChevronDown size={14} className="text-dim" />
            </p>
            <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-dim">Pomoc</p>
            <Channel name="stwórz-ticket" active={!ticket} />
            <Channel name="regulamin" />
            <p className="px-1.5 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-dim">Tickety</p>
            <div className={cx("transition-all duration-500 ease-out-soft", ticket ? "max-h-10 opacity-100" : "max-h-0 opacity-0")}>
              <Channel name="zamówienie-0042" active={ticket} locked />
            </div>
            <Channel name="pomoc-0041" locked />
          </div>
          {/* czat */}
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4 text-sm font-semibold">
              <Hash size={16} className="text-dim" />
              <span key={ticket ? "t" : "p"} className="motion-safe:animate-fade-up">{ticket ? "zamówienie-0042" : "stwórz-ticket"}</span>
            </div>

            <div className="relative flex-1 overflow-hidden px-4 py-4">
              {!ticket ? (
                <div key="panel" className="motion-safe:animate-fade-up">
                  <BotLine />
                  <div className="ml-12 mt-2 max-w-[22rem] rounded-lg border border-line-strong bg-[#111] p-4">
                    <p className="text-[15px] font-semibold">Centrum pomocy</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">Wybierz kategorię, a bot założy prywatny kanał tylko dla Ciebie i obsługi.</p>
                    <div className="my-3 h-px bg-line-strong" />
                    <div className="relative">
                      <div
                        className={cx(
                          "flex h-10 items-center justify-between rounded-md border bg-[#0a0a0a] px-3 text-[13px] transition-colors duration-300",
                          menuOpen ? "border-fg/50 text-fg" : "border-line-strong text-dim",
                        )}
                      >
                        {stage >= 2 ? "Zamówienie" : "Wybierz kategorię…"}
                        <ChevronDown size={15} className={cx("transition-transform duration-300", menuOpen && "rotate-180")} />
                      </div>
                      <div
                        className={cx(
                          "absolute inset-x-0 top-11 z-10 origin-top overflow-hidden rounded-md border border-line-strong bg-[#121212] shadow-2xl transition-all duration-300 ease-out-soft",
                          menuOpen ? "scale-y-100 opacity-100" : "pointer-events-none scale-y-95 opacity-0",
                        )}
                      >
                        {[
                          ["Zamówienie", "Chcesz coś zamówić"],
                          ["Pomoc", "Masz pytanie"],
                          ["Partnerstwo", "Współpraca"],
                        ].map(([t, d], i) => (
                          <div key={t} className={cx("flex items-center gap-3 px-3 py-2.5 transition-colors duration-200", i === 0 && stage === 2 && "bg-white/[0.08]")}>
                            <MessageSquare size={15} className="text-muted" />
                            <div>
                              <p className="text-[13px] font-medium">{t}</p>
                              <p className="text-[11px] text-dim">{d}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div key="ticket" className="space-y-4">
                  <div className="motion-safe:animate-fade-up">
                    <BotLine />
                    <div className="ml-12 mt-2 max-w-[22rem] rounded-lg border border-line-strong bg-[#111] p-4">
                      <p className="flex items-center gap-2 text-[15px] font-semibold">
                        <ShieldCheck size={16} /> Ticket #0042
                      </p>
                      <div className="mt-3 grid gap-2 text-[12.5px]">
                        <Row k="Kategoria" v="Zamówienie" />
                        <Row k="Opis" v={ANSWER} mono />
                      </div>
                      <div className="my-3 h-px bg-line-strong" />
                      <div className="flex gap-2">
                        <span className="rounded-md bg-fg px-3 py-1.5 text-[12px] font-semibold text-ink">Przejmij</span>
                        <span className="rounded-md border border-line-strong px-3 py-1.5 text-[12px] font-medium">Zamknij</span>
                      </div>
                    </div>
                  </div>
                  {stage >= 6 ? (
                    <div className="motion-safe:animate-fade-up">
                      <UserLine name="Obsługa" text="Cześć! Już patrzę na zamówienie, zaraz odpiszę z wyceną." />
                    </div>
                  ) : (
                    <p className="ml-12 flex items-center gap-2 text-[12px] text-dim">
                      <span className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span key={i} className="size-1.5 motion-safe:animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 150}ms` }} />
                        ))}
                      </span>
                      Obsługa pisze…
                    </p>
                  )}
                </div>
              )}

              {/* modal formularza */}
              <div className={cx("absolute inset-0 z-20 grid place-items-center bg-black/60 p-4 transition-opacity duration-300", modal ? "opacity-100" : "pointer-events-none opacity-0")}>
                <div
                  className={cx(
                    "w-full max-w-[19rem] rounded-xl border border-line-strong bg-[#111] p-4 shadow-2xl transition-all duration-500 ease-out-soft",
                    modal ? "translate-y-0 scale-100" : "translate-y-3 scale-95",
                  )}
                >
                  <p className="text-[14px] font-semibold">Zamówienie</p>
                  <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Czego potrzebujesz?</p>
                  <div className="mt-1.5 flex min-h-10 items-center rounded-md border border-fg/40 bg-[#0a0a0a] px-3 text-[13px]">
                    {typed}
                    <span className="ml-px h-4 w-px motion-safe:animate-blink bg-fg" />
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <span className="px-2 py-1.5 text-[12px] text-muted">Anuluj</span>
                    <span className={cx("rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors duration-300", stage === 4 ? "bg-white text-ink" : "bg-fg/80 text-ink")}>
                      Wyślij
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mx-4 mb-4 flex h-11 shrink-0 items-center gap-3 rounded-lg bg-[#121212] px-3 text-[13px] text-dim">
              <Plus size={18} className="rounded-full bg-white/10 p-0.5" />
              Napisz na #{ticket ? "zamówienie-0042" : "stwórz-ticket"}
              <Smile size={18} className="ml-auto" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Channel({ name, active, locked }: { name: string; active?: boolean; locked?: boolean }) {
  return (
    <p className={cx("flex items-center gap-1.5 rounded-md px-1.5 py-1.5 text-[13px] transition-colors duration-300", active ? "bg-white/[0.08] text-fg" : "text-dim")}>
      {locked ? <Lock size={13} /> : <Hash size={14} />}
      <span className="truncate">{name}</span>
    </p>
  );
}

function BotLine() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-ink">
        <span className="fancy text-lg">7</span>
      </span>
      <p className="text-[14px] font-semibold">
        7code Tickets <span className="ml-1 rounded bg-white/90 px-1 py-px align-middle text-[9px] font-bold text-ink">APP</span>
        <span className="ml-2 text-[11px] font-normal text-dim">dzisiaj o 12:04</span>
      </p>
    </div>
  );
}

function UserLine({ name, text }: { name: string; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="size-9 shrink-0 rounded-full bg-raise ring-1 ring-line-strong" />
      <div>
        <p className="text-[14px] font-semibold">
          {name} <span className="ml-2 text-[11px] font-normal text-dim">dzisiaj o 12:05</span>
        </p>
        <p className="mt-0.5 text-[13.5px] text-fg/85">{text}</p>
      </div>
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-2">
      <span className="text-dim">{k}</span>
      <span className={cx("truncate", mono && "font-mono text-[11.5px]")}>{v}</span>
    </div>
  );
}
