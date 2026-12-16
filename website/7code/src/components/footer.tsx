import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "./logo";
import { btn } from "./ui";
import { CopyButton } from "./copy-button";

export function Footer() {
  return (
    <footer className="relative mt-32 overflow-hidden border-t border-line bg-[#050505]">
      <div aria-hidden className="line-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_top,#000_10%,transparent_75%)]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 border-b border-line py-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[36rem]">
            <h2 className="text-[clamp(2.25rem,4.6vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
              Masz pomysł na bota? <span className="fancy text-[1.08em] text-muted">Napisz.</span>
            </h2>
            <p className="mt-4 text-muted">Opisz, czego potrzebujesz. Odpowiem {site.responseTime}, a cały postęp zobaczysz w swoim panelu.</p>
          </div>
          <div className="flex flex-col gap-3 sm:items-start lg:items-end">
            <div className="flex flex-wrap gap-2.5">
              <Link href="/zamow" className={btn.primary}>
                Zamów bota <ArrowUpRight size={15} />
              </Link>
              <a href={site.discordInvite} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
                Discord
              </a>
            </div>
            <CopyButton value={site.email} label="E-mail" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-[18rem] text-sm leading-relaxed text-muted">{site.description.split(".")[0]}.</p>
          </div>
          <FooterCol title="Strona" links={[["Usługi", "/#uslugi"], ["Portfolio", "/portfolio"], ["Cennik", "/#cennik"], ["FAQ", "/#faq"]]} />
          <FooterCol title="Konto" links={[["Zaloguj się", "/logowanie"], ["Mój panel", "/panel"], ["Zamów bota", "/zamow"]]} />
          <FooterCol title="Informacje" links={[["Prywatność", "/prywatnosc"], ["Kontakt", `mailto:${site.email}`]]} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 text-sm text-muted">
          <span>© {new Date().getFullYear()} {site.domain}</span>
          <a href="#top" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 font-medium transition-colors hover:border-line-strong hover:text-fg">
            <ArrowUp size={14} /> Do góry
          </a>
        </div>
      </div>
      <div aria-hidden className="relative -mt-6 select-none overflow-hidden sm:-mt-16">
        <p className="mx-auto max-w-7xl translate-y-[24%] whitespace-nowrap px-4 text-center text-[clamp(6rem,29vw,24rem)] leading-[0.82] tracking-[-0.07em]">
          <span className="bg-[linear-gradient(180deg,rgb(255_255_255/0.22),rgb(255_255_255/0.015)_82%)] bg-clip-text text-transparent">
            <span className="fancy pr-[0.02em] text-[1.08em]">7</span>
            <span className="font-semibold">code</span>
          </span>
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([l, h]) => (
          <li key={h}>
            <Link href={h} className="text-muted transition-colors hover:text-fg">
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
