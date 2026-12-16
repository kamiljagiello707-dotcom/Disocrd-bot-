"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bot, Check, Coins, LayoutDashboard, Loader2, Lightbulb, Server, ShieldCheck, ShoppingBag, Ticket,
} from "lucide-react";
import { Switch } from "./switch";
import { createOrder, type OrderInput } from "@/actions/orders";
import { botTypes, budgets, deadlines, estimate, features, serverSizes } from "@/lib/site";
import { btn, cx, field, label } from "./ui";
import { useToast } from "./toast";

const DRAFT_KEY = "7code:order-draft";
const icons: Record<string, typeof Bot> = {
  ticket: Ticket, moderacja: ShieldCheck, ekonomia: Coins, sklep: ShoppingBag, dashboard: LayoutDashboard, custom: Lightbulb,
};
const sizes = serverSizes;

type Draft = {
  type: string; features: string[]; hosting: boolean; budget: string; deadline: string;
  title: string; description: string; discord: string; serverSize: string; name: string;
};

const empty: Draft = {
  type: "", features: ["slash"], hosting: false, budget: "", deadline: "", title: "", description: "", discord: "", serverSize: "", name: "",
};

const STEPS = ["Typ bota", "Funkcje", "Budżet i termin", "Opis", "Podsumowanie"];

export function OrderWizard({ loggedIn, initialType, defaults }: { loggedIn: boolean; initialType?: string; defaults: { name: string; discord: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [d, setD] = useState<Draft>({ ...empty, name: defaults.name, discord: defaults.discord });
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [ready, setReady] = useState(false);

  // Szkic z localStorage (przeżywa logowanie w trakcie). Czytamy go dopiero po hydratacji,
  // bo serwer nie zna pamięci przeglądarki; jednorazowe ustawienie stanu jest tu zamierzone.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { d: Draft; step: number };
        setD((cur) => ({ ...cur, ...saved.d, name: saved.d.name || cur.name, discord: saved.d.discord || cur.discord }));
        setStep(Math.min(saved.step ?? 0, 4));
      } else if (initialType && botTypes.some((b) => b.id === initialType)) {
        setD((cur) => ({ ...cur, type: initialType }));
        setStep(1);
      }
    } catch {}
    setReady(true);
  }, [initialType]);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (ready) localStorage.setItem(DRAFT_KEY, JSON.stringify({ d, step }));
  }, [d, step, ready]);

  const est = useMemo(() => estimate(d.type, d.features, d.deadline, d.hosting), [d.type, d.features, d.deadline, d.hosting]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const check = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0 && !d.type) e.type = "Wybierz, jakiego bota potrzebujesz.";
    if (s === 2) {
      if (!d.budget) e.budget = "Wybierz budżet.";
      if (!d.deadline) e.deadline = "Wybierz termin.";
    }
    if (s === 3) {
      if (d.title.trim().length < 3) e.title = "Nazwij projekt (min. 3 znaki).";
      if (d.description.trim().length < 20) e.description = "Opisz bota trochę dokładniej (min. 20 znaków).";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const top = useRef<HTMLDivElement>(null);
  const move = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    // przewiń do początku kreatora tylko wtedy, gdy uciekł nad ekran
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 80) {
      const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 110, behavior: smooth ? "smooth" : "auto" });
    }
  };
  const go = (to: number) => {
    if (to > step && !check(step)) return;
    move(to);
  };

  const submit = () =>
    start(async () => {
      const r = await createOrder(d as OrderInput);
      if (r.ok) {
        localStorage.removeItem(DRAFT_KEY);
        toast("Zamówienie wysłane");
        router.push(`/panel/zamowienia/${r.id}?nowe=1`);
        return;
      }
      if (r.needLogin) {
        router.push("/logowanie?next=/zamow");
        return;
      }
      if (r.fields) {
        setErrors(r.fields);
        const first = Object.keys(r.fields)[0];
        go(["type"].includes(first) ? 0 : ["budget", "deadline"].includes(first) ? 2 : 3);
      }
      toast(r.error ?? "Coś poszło nie tak", "error");
    });

  return (
    <div ref={top} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        {/* pasek kroków */}
        <ol className="mb-8 grid grid-cols-5 gap-2">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" onClick={() => i < step && go(i)} disabled={i > step} className="group w-full text-left disabled:cursor-default">
                <span className="block h-1 overflow-hidden rounded-full bg-line-strong">
                  <span className={cx("block h-full origin-left rounded-full bg-fg transition-transform duration-700 ease-out-soft", i <= step ? "scale-x-100" : "scale-x-0")} />
                </span>
                <span className={cx("mt-2.5 hidden text-[12.5px] transition-colors sm:block", i === step ? "text-fg" : i < step ? "text-muted group-hover:text-fg" : "text-dim")}>
                  <span className="fancy mr-1 text-[14px]">{i + 1}</span> {s}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div key={step} className={dir === 1 ? "motion-safe:animate-[slide-in-right_.5s_var(--ease-out-soft)_both]" : "motion-safe:animate-[slide-in-left_.5s_var(--ease-out-soft)_both]"}>
          {step === 0 && (
            <Step title="Jakiego bota potrzebujesz?" hint="Wybierz najbliższy typ. Szczegóły dopiszesz za chwilę.">
              <div className="grid gap-3 sm:grid-cols-2">
                {botTypes.map((t) => {
                  const I = icons[t.id] ?? Bot;
                  const on = d.type === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => {
                        set("type", t.id);
                        // typ już wybrany, więc bez walidacji (stan w tym domknięciu jest sprzed kliknięcia)
                        setTimeout(() => move(1), 180);
                      }}
                      aria-pressed={on}
                      className={cx(
                        "group flex items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-300 ease-out-soft hover:-translate-y-0.5",
                        on ? "border-fg bg-fg text-ink" : "border-line bg-card hover:border-line-strong hover:bg-card-hover",
                      )}
                    >
                      <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl", on ? "bg-ink text-fg" : "border border-line-strong bg-bg")}>
                        <I size={19} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{t.name}</span>
                        <span className={cx("mt-1 block text-sm", on ? "text-ink/70" : "text-muted")}>{t.short}</span>
                        <span className={cx("mt-3 block font-mono text-[12px]", on ? "text-ink" : "text-fg/80")}>{t.base ? `od ${t.base} zł` : "wycena"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <FieldError text={errors.type} />
            </Step>
          )}

          {step === 1 && (
            <Step title="Co ma umieć?" hint="Zaznacz wszystko, co przychodzi Ci do głowy. Szacunek po prawej przelicza się na bieżąco.">
              <div className="flex flex-wrap gap-2">
                {features.map((f) => {
                  const on = d.features.includes(f.id);
                  return (
                    <button
                      type="button"
                      key={f.id}
                      aria-pressed={on}
                      onClick={() => set("features", on ? d.features.filter((x) => x !== f.id) : [...d.features, f.id])}
                      className={cx(
                        "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-all duration-300 ease-out-soft active:scale-95",
                        on ? "border-fg bg-fg text-ink" : "border-line-strong text-muted hover:border-fg/50 hover:text-fg",
                      )}
                    >
                      <span className={cx("grid size-4 place-items-center rounded-full transition-all", on ? "bg-ink text-fg" : "border border-current")}>
                        {on && <Check size={10} strokeWidth={3.5} />}
                      </span>
                      {f.name}
                      {f.price > 0 && <span className={cx("font-mono text-[11px]", on ? "text-ink/60" : "text-dim")}>+{f.price}</span>}
                    </button>
                  );
                })}
              </div>
              <label className="mt-8 flex cursor-pointer items-center justify-between gap-6 rounded-2xl border border-line bg-card p-5 transition-colors hover:border-line-strong">
                <span className="flex items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-bg">
                    <Server size={19} />
                  </span>
                  <span>
                    <span className="block font-semibold">Hosting 24/7</span>
                    <span className="mt-1 block text-sm text-muted">Bot działa na moim serwerze, nie musisz nic stawiać. +30 zł / mies.</span>
                  </span>
                </span>
                <Switch on={d.hosting} onChange={(v) => set("hosting", v)} />
              </label>
            </Step>
          )}

          {step === 2 && (
            <Step title="Budżet i termin" hint="Pomaga mi dobrać zakres. Ostateczną cenę zobaczysz w wycenie.">
              <p className={label}>Budżet</p>
              <Segmented options={budgets} value={d.budget} onChange={(v) => set("budget", v)} />
              <FieldError text={errors.budget} />
              <p className={cx(label, "mt-8")}>Na kiedy?</p>
              <Segmented options={deadlines} value={d.deadline} onChange={(v) => set("deadline", v)} />
              <FieldError text={errors.deadline} />
              <p className={cx(label, "mt-8")}>Wielkość serwera (opcjonalnie)</p>
              <Segmented options={sizes} value={d.serverSize} onChange={(v) => set("serverSize", d.serverSize === v ? "" : v)} />
            </Step>
          )}

          {step === 3 && (
            <Step title="Opisz bota" hint="Im więcej konkretów, tym dokładniejsza wycena. Możesz wkleić linki do inspiracji.">
              <div className="grid gap-5">
                <div>
                  <label htmlFor="title" className={label}>Nazwa projektu</label>
                  <input id="title" className={field} value={d.title} maxLength={80} onChange={(e) => set("title", e.target.value)} placeholder="np. Bot ticketów dla sklepu" />
                  <FieldError text={errors.title} />
                </div>
                <div>
                  <label htmlFor="desc" className={label}>
                    Opis <span className="text-dim">({d.description.trim().length}/4000)</span>
                  </label>
                  <textarea
                    id="desc"
                    rows={8}
                    className={cx(field, "resize-y leading-relaxed")}
                    value={d.description}
                    maxLength={4000}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder={"Co bot ma robić krok po kroku? Jakie komendy, kanały, role?\nCzy ma coś zapisywać? Czy wzorujesz się na jakimś bocie?"}
                  />
                  <FieldError text={errors.description} />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={label}>Jak się do Ciebie zwracać?</label>
                    <input id="name" className={field} value={d.name} maxLength={60} onChange={(e) => set("name", e.target.value)} placeholder="Imię albo nick" />
                  </div>
                  <div>
                    <label htmlFor="discord" className={label}>Nick na Discordzie</label>
                    <input id="discord" className={field} value={d.discord} maxLength={40} onChange={(e) => set("discord", e.target.value)} placeholder="np. kamil_dev" />
                  </div>
                </div>
              </div>
            </Step>
          )}

          {step === 4 && (
            <Step title="Wszystko się zgadza?" hint="Po wysłaniu zamówienie trafi do Twojego panelu, a ja dostanę powiadomienie.">
              <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
                <Sum k="Typ" v={botTypes.find((b) => b.id === d.type)?.name} onEdit={() => go(0)} />
                <Sum k="Funkcje" v={d.features.map((f) => features.find((x) => x.id === f)?.name).join(", ") || "—"} onEdit={() => go(1)} />
                <Sum k="Hosting" v={d.hosting ? "Tak, 24/7" : "Nie"} onEdit={() => go(1)} />
                <Sum k="Budżet" v={budgets.find((b) => b.id === d.budget)?.name} onEdit={() => go(2)} />
                <Sum k="Termin" v={deadlines.find((x) => x.id === d.deadline)?.name} onEdit={() => go(2)} />
                <Sum k="Projekt" v={d.title} onEdit={() => go(3)} />
                <Sum k="Opis" v={d.description} onEdit={() => go(3)} long />
                {d.discord && <Sum k="Discord" v={d.discord} onEdit={() => go(3)} />}
              </dl>
              {!loggedIn && (
                <p className="mt-5 rounded-2xl border border-dashed border-line-strong p-4 text-sm text-muted">
                  Za chwilę poprosimy o e-mail i jednorazowy kod. Szkic się nie zgubi, wrócisz prosto tutaj.
                </p>
              )}
            </Step>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className={cx(btn.ghost, "h-11 px-4 disabled:opacity-0")}>
            <ArrowLeft size={16} /> Wstecz
          </button>
          {step < 4 ? (
            <button type="button" onClick={() => go(step + 1)} className={cx(btn.primary, "group px-6")}>
              Dalej <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={pending} className={cx(btn.primary, "min-w-[12rem] px-6")}>
              {pending ? <Loader2 size={17} className="motion-safe:animate-spin" /> : loggedIn ? <>Wyślij zamówienie <ArrowRight size={16} /></> : <>Zaloguj i wyślij <ArrowRight size={16} /></>}
            </button>
          )}
        </div>
      </div>

      {/* boczne podsumowanie */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Szacunek</p>
          <p key={est ? `${est.min}-${est.max}` : "none"} className="mt-3 motion-safe:animate-fade-up text-[2rem] font-semibold leading-none tracking-[-0.04em]">
            {est ? (
              <>
                {est.min}–{est.max} <span className="text-xl text-muted">zł</span>
              </>
            ) : (
              <span className="fancy font-normal text-muted">{d.type === "custom" ? "wycena indywidualna" : "wybierz typ"}</span>
            )}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-dim">Orientacyjnie. Dokładną cenę dostaniesz w panelu po przeczytaniu opisu.</p>
          <div className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
            <Mini k="Typ" v={botTypes.find((b) => b.id === d.type)?.name} />
            <Mini k="Funkcje" v={d.features.length ? String(d.features.length) : undefined} />
            <Mini k="Hosting" v={d.hosting ? "tak" : "nie"} />
            <Mini k="Termin" v={deadlines.find((x) => x.id === d.deadline)?.name} />
          </div>
        </div>
      </aside>
    </div>
  );
}

function Step({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-[clamp(1.6rem,3vw,2.1rem)] font-semibold tracking-[-0.035em]">{title}</h2>
      <p className="mb-7 mt-2 text-muted">{hint}</p>
      {children}
    </div>
  );
}

function Segmented({ options, value, onChange }: { options: { id: string; name: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o.id}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            "h-11 rounded-xl border px-4 text-sm font-medium transition-all duration-300 ease-out-soft active:scale-95",
            value === o.id ? "border-fg bg-fg text-ink" : "border-line-strong text-muted hover:border-fg/50 hover:text-fg",
          )}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <p role="alert" className="mt-2.5 motion-safe:animate-fade-up text-[13px] text-fg">— {text}</p>;
}

function Sum({ k, v, onEdit, long }: { k: string; v?: string; onEdit: () => void; long?: boolean }) {
  return (
    <div className="grid grid-cols-[7rem_1fr_auto] items-start gap-4 px-5 py-4 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className={cx("min-w-0", long ? "whitespace-pre-wrap break-words" : "truncate")}>{v || "—"}</dd>
      <button type="button" onClick={onEdit} className="text-[12.5px] text-dim underline-offset-4 hover:text-fg hover:underline">
        zmień
      </button>
    </div>
  );
}

function Mini({ k, v }: { k: string; v?: string }) {
  return (
    <p className="flex justify-between gap-3">
      <span className="text-dim">{k}</span>
      <span className="truncate text-right">{v ?? "—"}</span>
    </p>
  );
}
