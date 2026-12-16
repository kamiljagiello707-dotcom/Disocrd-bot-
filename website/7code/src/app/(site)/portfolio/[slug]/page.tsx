import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Page } from "@/components/page";
import { ProjectCover } from "@/components/project-cover";
import { Reveal } from "@/components/reveal";
import { btn, card, cx, eyebrow } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { projectBySlug, publishedProjects } from "@/lib/data";

const typeFor: Record<string, string> = {
  Tickety: "ticket",
  Moderacja: "moderacja",
  Ekonomia: "ekonomia",
  Sklepy: "sklep",
  "Panele www": "dashboard",
};

function hostOf(link: string | null) {
  if (!link) return null;
  try {
    return new URL(link).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return { title: "Nie znaleziono" };
  return { title: p.title, description: p.summary };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const user = await getUser();
  const p = projectBySlug(slug, user?.role === "admin");
  if (!p) notFound();

  const list = publishedProjects();
  const i = list.findIndex((x) => x.slug === p.slug);
  const next = list.length > 1 && i !== -1 ? list[(i + 1) % list.length] : null;
  const host = hostOf(p.link);

  return (
    <Page>
      <article className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 sm:pt-36 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/portfolio" className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
            <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" /> Portfolio
          </Link>
          {!p.published && <span className="rounded-full border border-dashed border-line-strong px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Szkic · widzisz jako admin</span>}
        </div>

        <ViewTransition name={`project-${p.slug}`} share="morph" default="none">
          <ProjectCover project={p} large className="mt-6 aspect-[4/3] rounded-3xl border border-line sm:aspect-[21/9]" />
        </ViewTransition>

        <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
          <div>
            <p className={eyebrow}>
              {p.category}
              {p.year ? ` · ${p.year}` : ""}
            </p>
            <h1 className="mt-4 text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.05em]">{p.title}</h1>
            <p className="mt-6 max-w-[40rem] text-xl leading-relaxed text-fg/80 text-balance">{p.summary}</p>
            <div className="mt-10 space-y-5 text-[1.0625rem] leading-[1.75] text-muted">
              {p.body
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((para, k) => (
                  <Reveal key={k} as="p" delay={k * 60} className="max-w-[40rem]">
                    {para}
                  </Reveal>
                ))}
            </div>
          </div>

          <aside className="space-y-3 lg:sticky lg:top-28 lg:self-start">
            {p.stats.length > 0 && (
              <div className={cx(card, "grid grid-cols-2 gap-px overflow-hidden bg-line p-0")}>
                {p.stats.map((s, k) => (
                  <div key={k} className={cx("bg-card p-5", p.stats.length % 2 === 1 && k === p.stats.length - 1 && "col-span-2")}>
                    <p className="text-3xl font-semibold tracking-[-0.04em] tabular">{s.value}</p>
                    <p className="mt-1 text-[13px] text-muted">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
            {p.stack.length > 0 && (
              <div className={cx(card, "p-5")}>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-dim">Technologie</p>
                <ul className="mt-3 space-y-2">
                  {p.stack.map((s) => (
                    <li key={s} className="flex items-center gap-2.5 text-sm">
                      <span className="size-1.5 rounded-full bg-fg/60" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {p.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-1 pt-1">
                {p.tags.map((t) => (
                  <span key={t} className="rounded-full border border-line px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
                    {t}
                  </span>
                ))}
              </div>
            )}
            {host && (
              <a href={p.link!} target="_blank" rel="noopener noreferrer" className={cx(btn.secondary, "group w-full justify-between")}>
                {host} <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            )}
            <Link href={`/zamow?typ=${typeFor[p.category] ?? "custom"}`} className={cx(btn.primary, "group w-full")}>
              Chcę coś podobnego <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </aside>
        </div>

        {next && (
          <Reveal className="mt-28 border-t border-line pt-10">
            <Link href={`/portfolio/${next.slug}`} className="group flex items-end justify-between gap-6">
              <div>
                <p className={eyebrow}>Następny projekt</p>
                <p className="mt-3 text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-none tracking-[-0.05em] transition-colors duration-300 group-hover:text-fg text-fg/70">
                  {next.title}
                </p>
              </div>
              <span className="grid size-14 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-out-soft group-hover:rotate-45 group-hover:border-fg group-hover:bg-fg group-hover:text-ink">
                <ArrowUpRight size={20} />
              </span>
            </Link>
          </Reveal>
        )}
      </article>
    </Page>
  );
}
