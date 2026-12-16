import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowRight, ArrowUpRight, Bell, Check, KeyRound, LayoutDashboard, MessagesSquare, Plus, Receipt } from "lucide-react";
import { Page } from "@/components/page";
import { DiscordMock } from "@/components/discord-mock";
import { Reveal } from "@/components/reveal";
import { ProjectCover } from "@/components/project-cover";
import { btn, card, cx, eyebrow, sectionTitle } from "@/components/ui";
import { botTypes, packages, site } from "@/lib/site";
import { publishedProjects } from "@/lib/data";

const marquee = ["Tickety", "Moderacja", "Ekonomia", "Weryfikacja", "Sklepy", "Płatności", "Giveawaye", "Logi", "Transkrypty HTML", "Panele www", "Components V2", "Statystyki"];

const faq = [
  ["Ile trwa zrobienie bota?", "Prosty bot to zwykle kilka dni. Większe systemy z panelem www i płatnościami 1–3 tygodnie. Dokładny termin dostajesz razem z wyceną."],
  ["Jak wygląda płatność?", "Najpierw wycena w panelu. Po jej akceptacji ustalamy formę płatności (zwykle zaliczka i reszta po testach). Nic nie płacisz, zanim nie zobaczysz ceny."],
  ["Czy dostanę kod bota?", "Tak. Kod jest Twój, razem z instrukcją uruchomienia. Mogę też hostować bota 24/7, jeśli nie chcesz się tym zajmować."],
  ["Czy mogę zamówić poprawki później?", "Tak. Każdy pakiet ma okres darmowych poprawek, a nowe funkcje dopisujesz jako kolejne zamówienie w panelu."],
  ["Po co logowanie mailem?", "Żeby nie wymyślać hasła. Wpisujesz e-mail, dostajesz 6-cyfrowy kod i jesteś w panelu, gdzie widzisz status zamówienia i piszesz ze mną."],
  ["Na czym piszesz boty?", "Głównie Node.js i discord.js v14 z nowymi komponentami wiadomości (Components V2). Bazy: SQLite, PostgreSQL albo MongoDB, zależnie od projektu."],
];

export default function Home() {
  const projects = publishedProjects();
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const showcase = featured.length ? featured : projects.slice(0, 3);

  return (
    <Page>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-x-clip">
        <div aria-hidden className="line-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(70%_60%_at_50%_30%,#000,transparent)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-x-14 gap-y-16 px-4 pb-20 pt-32 sm:px-6 sm:pt-40 lg:grid-cols-[1fr_1.08fr] lg:px-8 lg:pb-28">
          <div className="min-w-0">
            <p className={cx(eyebrow, "motion-safe:animate-fade-up")}>
              <span className="relative grid size-2 place-items-center">
                <span className="absolute size-2 motion-safe:animate-ping rounded-full bg-fg/50 [animation-duration:2.2s]" />
                <span className="relative size-2 rounded-full bg-fg" />
              </span>
              Przyjmuję zamówienia
            </p>
            <h1 className="mt-6 text-[clamp(3rem,7vw,5.5rem)] font-semibold leading-[0.98] tracking-[-0.05em]">
              <span className="block">
                {["Boty,", "które"].map((w, i) => (
                  <span key={w} className="-mb-[0.12em] mr-[0.22em] inline-block overflow-hidden pb-[0.12em] align-top">
                    <span className="inline-block motion-safe:animate-rise" style={{ animationDelay: `${80 + i * 90}ms` }}>
                      {w}
                    </span>
                  </span>
                ))}
              </span>
              <span className="fancy block motion-safe:animate-write text-[1.08em] leading-[1] text-muted" style={{ animationDelay: "320ms" }}>
                robią robotę.
              </span>
            </h1>
            <p className="mt-7 max-w-[32rem] motion-safe:animate-fade-up text-[1.0625rem] leading-relaxed text-muted [animation-delay:520ms]" style={{ textWrap: "pretty" }}>
              Piszę boty Discord na zamówienie: tickety, moderację, ekonomię, sklepy i panele www. Zamawiasz w formularzu, a status, wycenę i rozmowę ze mną masz w swoim panelu.
            </p>
            <div className="mt-9 flex flex-wrap gap-3 motion-safe:animate-fade-up [animation-delay:640ms]">
              <Link href="/zamow" className={cx(btn.primary, "group h-12 px-6")}>
                Zamów bota
                <ArrowRight size={16} className="transition-transform duration-300 ease-out-soft group-hover:translate-x-1" />
              </Link>
              <Link href="/portfolio" className={cx(btn.secondary, "h-12 px-6")}>
                Zobacz portfolio
              </Link>
            </div>
            <ul className="mt-10 grid max-w-[32rem] grid-cols-1 gap-3 text-sm text-muted motion-safe:animate-fade-up [animation-delay:800ms] sm:grid-cols-3">
              {[
                ["Odpowiedź", site.responseTime.replace("zwykle ", "")],
                ["Logowanie", "kodem z maila"],
                ["Kod bota", "na własność"],
              ].map(([k, v]) => (
                <li key={k} className="border-l border-line-strong pl-3">
                  <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-dim">{k}</span>
                  <span className="text-fg">{v}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 motion-safe:animate-fade-up [animation-delay:300ms]">
            <DiscordMock />
          </div>
        </div>
      </section>

      {/* ---------- MARQUEE ---------- */}
      <div className="relative overflow-hidden border-y border-line bg-[#050505] py-5 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="flex w-max motion-safe:animate-marquee gap-10 hover:[animation-play-state:paused]">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i} className="flex items-center gap-10 whitespace-nowrap text-[1.375rem] tracking-[-0.02em] text-muted">
              {i % 3 === 1 ? <span className="fancy text-[1.12em] text-fg">{m}</span> : m}
              <span className="size-1.5 rounded-full bg-line-strong" />
            </span>
          ))}
        </div>
      </div>

      {/* ---------- USŁUGI ---------- */}
      <section id="uslugi" className="mx-auto max-w-7xl px-4 py-28 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className={eyebrow}>01 · Usługi</p>
            <h2 className={cx(sectionTitle, "mt-4 max-w-[40rem]")}>
              Czego potrzebuje <span className="fancy text-[1.08em] text-muted">Twój serwer?</span>
            </h2>
          </div>
          <p className="max-w-[24rem] text-muted">Każdy typ możesz zamówić osobno albo połączyć w jeden bot. Ceny to punkt startowy, dokładną wycenę dostajesz w panelu.</p>
        </Reveal>

        <div className="mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {botTypes.map((t, i) => (
            <Reveal key={t.id} delay={(i % 3) * 80}>
              <Link href={`/zamow?typ=${t.id}`} className={cx(card, "group flex h-full flex-col p-3 transition-[border-color,background-color,transform] duration-500 ease-out-soft hover:-translate-y-1 hover:border-line-strong hover:bg-card-hover")}>
                <div className="relative h-44 overflow-hidden rounded-xl border border-line bg-bg">
                  <ServicePreview id={t.id} />
                </div>
                <div className="flex flex-1 flex-col px-2 pb-2 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold tracking-[-0.02em]">{t.name}</h3>
                    <ArrowUpRight size={18} className="shrink-0 text-dim transition-all duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.short}</p>
                  <p className="mt-auto pt-5 font-mono text-[13px] text-fg">{t.base ? `od ${t.base} zł` : "wycena indywidualna"}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- PORTFOLIO ---------- */}
      {showcase.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className={eyebrow}>02 · Portfolio</p>
              <h2 className={cx(sectionTitle, "mt-4")}>
                Wybrane <span className="fancy text-[1.08em] text-muted">realizacje.</span>
              </h2>
            </div>
            <Link href="/portfolio" className="group inline-flex items-center gap-1.5 text-sm font-medium text-fg/70 transition-colors hover:text-fg">
              Całe portfolio <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
          <div className="mt-12 grid gap-3 lg:grid-cols-2">
            {showcase.map((p, i) => (
              <Reveal key={p.id} delay={i * 90} className={cx(i === 0 && showcase.length === 3 && "lg:row-span-2")}>
                <Link href={`/portfolio/${p.slug}`} className={cx(card, "group block h-full overflow-hidden p-2 transition-colors duration-500 hover:border-line-strong")}>
                  <ViewTransition name={`project-${p.slug}`} share="morph" default="none">
                    <ProjectCover project={p} className={cx("rounded-xl", i === 0 && showcase.length === 3 ? "aspect-[4/3] lg:aspect-auto lg:h-[calc(100%-5.5rem)]" : "aspect-[16/9]")} />
                  </ViewTransition>
                  <div className="flex items-end justify-between gap-4 px-3 pb-2 pt-4">
                    <p className="line-clamp-2 max-w-[34rem] text-sm leading-relaxed text-muted">{p.summary}</p>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-out-soft group-hover:rotate-45 group-hover:border-fg group-hover:bg-fg group-hover:text-ink">
                      <ArrowUpRight size={17} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ---------- PROCES ---------- */}
      <section id="proces" className="mx-auto max-w-7xl px-4 py-28 sm:px-6 lg:px-8">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <p className={eyebrow}>03 · Proces</p>
            <h2 className={cx(sectionTitle, "mt-4")}>
              Od pomysłu do bota <span className="fancy text-[1.08em] text-muted">w pięciu krokach.</span>
            </h2>
            <p className="mt-5 max-w-[26rem] text-muted">Każdy krok widzisz w panelu klienta. Gdy coś się zmienia, dostajesz maila.</p>
            <Link href="/zamow" className={cx(btn.primary, "mt-8")}>
              Zacznij od formularza <ArrowRight size={15} />
            </Link>
          </Reveal>
          <ol className="relative">
            <span aria-hidden className="absolute bottom-6 left-[1.4rem] top-6 w-px bg-gradient-to-b from-line-strong via-line-strong to-transparent" />
            {[
              ["Zamówienie", "Wypełniasz formularz: typ bota, funkcje, budżet i termin. Zajmuje to dwie minuty."],
              ["Wycena", "Dostajesz cenę i termin w panelu. Akceptujesz jednym kliknięciem albo dopytujesz na czacie."],
              ["Realizacja", "Piszę bota. W panelu widzisz status i możesz dorzucić uwagi w każdej chwili."],
              ["Testy", "Bot ląduje na Twoim serwerze testowo. Sprawdzasz wszystko, ja nanoszę poprawki."],
              ["Oddanie", "Dostajesz kod, instrukcję i okres wsparcia. Opcjonalnie hostuję bota 24/7."],
            ].map(([t, d], i) => (
              <Reveal as="li" key={t} delay={i * 60} className="relative flex gap-6 pb-10 last:pb-0">
                <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full border border-line-strong bg-bg">
                  <span className="fancy text-xl">{i + 1}</span>
                </span>
                <div className={cx(card, "flex-1 p-6 transition-colors duration-500 hover:border-line-strong")}>
                  <h3 className="text-lg font-semibold tracking-[-0.02em]">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- PANEL KLIENTA ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className={cx(card, "relative overflow-hidden p-6 sm:p-10 lg:p-14")}>
          <div aria-hidden className="dot-grid absolute inset-0 [mask-image:radial-gradient(60%_80%_at_80%_50%,#000,transparent)]" />
          <div className="relative grid items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <p className={eyebrow}>04 · Panel klienta</p>
              <h2 className={cx(sectionTitle, "mt-4")}>
                Wszystko w <span className="fancy text-[1.08em] text-muted">jednym miejscu.</span>
              </h2>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {[
                  [KeyRound, "Bez haseł", "Logujesz się kodem z maila."],
                  [LayoutDashboard, "Status na żywo", "Widzisz, na jakim etapie jest bot."],
                  [MessagesSquare, "Czat w zamówieniu", "Pytania i pliki w jednym wątku."],
                  [Receipt, "Wycena do akceptacji", "Jedno kliknięcie i ruszamy."],
                  [Bell, "Powiadomienia", "Mail przy każdej zmianie."],
                  [Plus, "Kolejne zamówienia", "Historia wszystkich projektów."],
                ].map(([Icon, t, d]) => {
                  const I = Icon as typeof KeyRound;
                  return (
                    <li key={t as string} className="flex gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line-strong bg-bg">
                        <I size={16} />
                      </span>
                      <span>
                        <span className="block text-[15px] font-medium">{t as string}</span>
                        <span className="text-sm text-muted">{d as string}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
            <Reveal delay={120}>
              <PanelPreview />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- CENNIK ---------- */}
      <section id="cennik" className="mx-auto max-w-7xl px-4 py-28 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <p className={cx(eyebrow, "justify-center")}>05 · Cennik</p>
          <h2 className={cx(sectionTitle, "mx-auto mt-4 max-w-[40rem]")}>
            Uczciwe ceny, <span className="fancy text-[1.08em] text-muted">bez niespodzianek.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid gap-3 lg:grid-cols-3">
          {packages.map((p, i) => (
            <Reveal key={p.name} delay={i * 90}>
              <div
                className={cx(
                  "flex h-full flex-col rounded-2xl border p-7 transition-transform duration-500 ease-out-soft hover:-translate-y-1",
                  p.featured ? "border-fg bg-fg text-ink shadow-[0_40px_100px_-40px_rgb(255_255_255/0.35)]" : "border-line bg-card",
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  {p.featured && <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-fg">Najczęściej wybierany</span>}
                </div>
                <p className={cx("mt-6 text-[2.75rem] font-semibold leading-none tracking-[-0.04em]", p.price === "wycena" && "fancy font-normal")}>{p.price}</p>
                <p className={cx("mt-3 text-sm", p.featured ? "text-ink/70" : "text-muted")}>{p.desc}</p>
                <ul className="mt-7 space-y-3 text-sm">
                  {p.items.map((it) => (
                    <li key={it} className="flex items-center gap-2.5">
                      <span className={cx("grid size-5 place-items-center rounded-full", p.featured ? "bg-ink text-fg" : "bg-raise text-fg ring-1 ring-line-strong")}>
                        <Check size={11} strokeWidth={3} />
                      </span>
                      {it}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-9">
                  <Link
                    href="/zamow"
                    className={cx(
                      "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors",
                      p.featured ? "bg-ink text-fg hover:bg-black" : "border border-line-strong hover:border-fg hover:bg-fg hover:text-ink",
                    )}
                  >
                    Wybierz {p.name} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <Reveal>
          <p className={eyebrow}>06 · FAQ</p>
          <h2 className={cx(sectionTitle, "mt-4")}>
            Pytania <span className="fancy text-[1.08em] text-muted">przed startem.</span>
          </h2>
          <p className="mt-5 max-w-[24rem] text-muted">
            Nie ma tu Twojego pytania? Napisz na <a className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg" href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        </Reveal>
        <Reveal delay={100} className="divide-y divide-line border-y border-line">
          {faq.map(([q, a]) => (
            <details key={q} className="acc group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[1.0625rem] font-medium transition-colors hover:text-white">
                {q}
                <span className="relative grid size-8 shrink-0 place-items-center rounded-full border border-line-strong transition-all duration-500 ease-out-soft group-open:rotate-45 group-open:border-fg group-open:bg-fg group-open:text-ink">
                  <Plus size={15} />
                </span>
              </summary>
              <p className="max-w-[40rem] pb-6 pr-12 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </Reveal>
      </section>
    </Page>
  );
}

/* ---------- miniatury usług ---------- */

function ServicePreview({ id }: { id: string }) {
  const base = "absolute inset-0 p-4";
  switch (id) {
    case "ticket":
      return (
        <div className={cx(base, "space-y-2")}>
          {[
            ["zamówienie-0042", "otwarty", true],
            ["pomoc-0041", "przejęty", false],
            ["reklamacja-0040", "zamknięty", false],
          ].map(([n, s, on], i) => (
            <div key={n as string} className="flex items-center justify-between rounded-lg border border-line bg-card px-3 py-2.5 transition-transform duration-500 ease-out-soft group-hover:translate-x-1" style={{ transitionDelay: `${i * 50}ms` }}>
              <span className="font-mono text-[12px] text-muted"># {n as string}</span>
              <span className={cx("rounded-full px-2 py-0.5 text-[10.5px] font-medium", on ? "bg-fg text-ink" : "border border-line-strong text-muted")}>{s as string}</span>
            </div>
          ))}
        </div>
      );
    case "moderacja":
      return (
        <div className={cx(base, "space-y-1.5 font-mono text-[11.5px]")}>
          {[
            ["12:04", "MUTE", "spam linkami", "10m"],
            ["12:06", "WARN", "caps lock", "1/3"],
            ["12:09", "BAN", "raid", "perm"],
            ["12:10", "VERIFY", "nowy członek", "ok"],
          ].map(([t, a, r, d], i) => (
            <p key={t} className="flex gap-3 text-muted transition-transform duration-500 ease-out-soft group-hover:translate-x-1" style={{ transitionDelay: `${i * 50}ms` }}>
              <span className="text-dim">{t}</span>
              <span className="w-12 text-fg">{a}</span>
              <span className="flex-1 truncate">{r}</span>
              <span>{d}</span>
            </p>
          ))}
        </div>
      );
    case "ekonomia":
      return (
        <div className={cx(base, "flex flex-col justify-end gap-2")}>
          {[92, 74, 58, 41].map((w, i) => (
            <div key={w} className="flex items-center gap-3">
              <span className="fancy w-4 text-sm text-muted">{i + 1}</span>
              <div className="h-6 flex-1 overflow-hidden rounded-md bg-raise">
                <div className="h-full origin-left rounded-md bg-fg/90 transition-transform duration-700 ease-out-soft group-hover:scale-x-105" style={{ width: `${w}%`, opacity: 1 - i * 0.2 }} />
              </div>
              <span className="w-14 text-right font-mono text-[11px] text-muted">{(w * 137).toLocaleString("pl-PL")}</span>
            </div>
          ))}
        </div>
      );
    case "sklep":
      return (
        <div className={cx(base, "grid grid-cols-2 gap-2")}>
          {[
            ["Ranga VIP", "29 zł"],
            ["Pakiet 1000", "15 zł"],
          ].map(([n, p]) => (
            <div key={n} className="flex flex-col rounded-lg border border-line bg-card p-3">
              <span className="aspect-[2/1] rounded-md bg-raise dot-grid" />
              <span className="mt-2 text-[12.5px] font-medium">{n}</span>
              <span className="mt-auto flex items-center justify-between pt-2">
                <span className="font-mono text-[12px]">{p}</span>
                <span className="rounded-md bg-fg px-2 py-0.5 text-[10.5px] font-semibold text-ink">Kup</span>
              </span>
            </div>
          ))}
        </div>
      );
    case "dashboard":
      return (
        <div className={cx(base, "grid grid-cols-[4.5rem_1fr] gap-3")}>
          <div className="space-y-1.5">
            {[1, 0, 0, 0].map((a, i) => (
              <span key={i} className={cx("block h-5 rounded", a ? "bg-fg/90" : "bg-raise")} />
            ))}
          </div>
          <div className="space-y-2.5">
            {["Powitania", "Automod", "Logi"].map((n, i) => (
              <div key={n} className="flex items-center justify-between rounded-md border border-line bg-card px-2.5 py-2 text-[11.5px]">
                {n}
                <span className={cx("relative h-4 w-7 rounded-full transition-colors duration-500", i !== 1 ? "bg-fg" : "bg-line-strong group-hover:bg-fg")}>
                  <span className={cx("absolute top-0.5 size-3 rounded-full transition-all duration-500 ease-out-soft", i !== 1 ? "left-3.5 bg-ink" : "left-0.5 bg-muted group-hover:left-3.5 group-hover:bg-ink")} />
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    default:
      return (
        <div className={cx(base, "flex flex-col")}>
          <div className="flex-1 rounded-lg border border-line bg-card p-3 text-[13px] leading-relaxed text-muted">
            Bot, który co tydzień losuje nagrody dla najaktywniejszych i
            <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 motion-safe:animate-blink bg-fg" />
          </div>
          <span className="mt-2 self-end rounded-lg bg-fg px-3 py-1.5 text-[11.5px] font-semibold text-ink">Wyślij do wyceny</span>
        </div>
      );
  }
}

function PanelPreview() {
  const steps = ["Nowe", "Wycena", "Realizacja", "Testy", "Gotowe"];
  return (
    <div className="relative">
      <div className="rounded-2xl border border-line-strong bg-bg p-5 shadow-[0_40px_100px_-40px_rgb(0_0_0/0.95)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] text-dim">#0042</p>
            <p className="mt-1 text-lg font-semibold tracking-[-0.02em]">Bot ticketów z panelem www</p>
          </div>
          <span className="rounded-full bg-fg px-2.5 py-1 text-[11px] font-semibold text-ink">Realizacja</span>
        </div>
        <div className="mt-5 grid grid-cols-5 gap-1.5">
          {steps.map((s, i) => (
            <div key={s}>
              <div className={cx("h-1 rounded-full", i < 3 ? "bg-fg" : "bg-line-strong")} />
              <p className={cx("mt-2 text-[10.5px]", i < 3 ? "text-fg" : "text-dim")}>{s}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5 border-t border-line pt-5">
          <div className="max-w-[80%] rounded-2xl rounded-bl-md border border-line bg-card px-3.5 py-2.5 text-[13px] text-fg/90">Panel logowania gotowy, wrzucam podgląd na serwer testowy.</div>
          <div className="ml-auto max-w-[70%] rounded-2xl rounded-br-md bg-fg px-3.5 py-2.5 text-[13px] text-ink">Super, a da się dodać ciemny motyw?</div>
          <p className="flex items-center justify-center gap-2 py-1 text-[11px] text-dim">
            <span className="h-px w-8 bg-line" /> Wycena zaakceptowana · 450 zł <span className="h-px w-8 bg-line" />
          </p>
        </div>
      </div>
      <div className="glass absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-line-strong px-4 py-3 shadow-2xl motion-safe:animate-float sm:-left-8">
        <span className="grid size-8 place-items-center rounded-full bg-fg text-ink">
          <Bell size={15} />
        </span>
        <span className="text-[13px]">
          <span className="block font-medium">Nowa wiadomość</span>
          <span className="text-muted">w zamówieniu #0042</span>
        </span>
      </div>
    </div>
  );
}
