import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Page } from "@/components/page";
import { PortfolioGrid } from "@/components/portfolio-grid";
import { Reveal } from "@/components/reveal";
import { btn, cx, eyebrow } from "@/components/ui";
import { publishedProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Boty Discord, panele www i strony zrobione przez 7code.",
};

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ kategoria?: string }> }) {
  const { kategoria } = await searchParams;
  const items = publishedProjects();
  return (
    <Page>
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className={eyebrow}>Portfolio · {items.length} {items.length === 1 ? "projekt" : items.length < 5 ? "projekty" : "projektów"}</p>
            <h1 className="mt-4 text-[clamp(2.75rem,7vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.055em]">
              Rzeczy, które <br />
              <span className="fancy text-[1.08em] text-muted">już działają.</span>
            </h1>
          </div>
          <p className="max-w-[24rem] text-muted">Boty, panele i strony robione dla serwerów Discord. Kliknij projekt, żeby zobaczyć szczegóły.</p>
        </div>

        <div className="mt-14">
          {items.length > 0 ? (
            <PortfolioGrid
              initial={kategoria ?? "Wszystkie"}
              items={items.map(({ id, slug, title, category, summary, cover, year, tags }) => ({ id, slug, title, category, summary, cover, year, tags }))}
            />
          ) : (
            <p className="text-muted">Portfolio jest jeszcze puste.</p>
          )}
        </div>

        <Reveal className="mt-24 flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-card p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <p className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Następny może być <span className="fancy text-[1.1em] text-muted">twój.</span>
            </p>
            <p className="mt-2 text-muted">Opisz pomysł, a wycenę dostaniesz w panelu.</p>
          </div>
          <Link href="/zamow" className={cx(btn.primary, "group")}>
            Zamów bota <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </Reveal>
      </section>
    </Page>
  );
}
