import type { Metadata } from "next";
import Link from "next/link";
import { Eye, EyeOff, Pencil, Plus, Star } from "lucide-react";
import { toggleFeatured, togglePublish } from "@/actions/admin";
import { Page } from "@/components/page";
import { ProjectCover } from "@/components/project-cover";
import { btn, card, cx, eyebrow } from "@/components/ui";
import { allProjects } from "@/lib/data";
import { date } from "@/lib/format";

export const metadata: Metadata = { title: "Portfolio" };

export default async function AdminPortfolio({ searchParams }: { searchParams: Promise<{ zapisano?: string }> }) {
  const { zapisano } = await searchParams;
  const projects = allProjects();
  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrow}>Admin</p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            Portfolio<span className="fancy text-muted">.</span>
          </h1>
          <p className="mt-2 text-sm text-muted">
            {projects.filter((p) => p.published).length} opublikowanych · {projects.filter((p) => !p.published).length} szkiców
          </p>
        </div>
        <Link href="/admin/portfolio/nowy" className={btn.primary}>
          <Plus size={16} /> Dodaj projekt
        </Link>
      </div>

      {zapisano && (
        <p role="status" className="mt-6 rounded-xl border border-fg/30 bg-white/[0.04] px-4 py-3 text-sm motion-safe:animate-fade-up">
          Zapisano „{zapisano}”.
        </p>
      )}

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id} className={cx(card, "group flex flex-col overflow-hidden p-2", !p.published && "border-dashed")}>
            <Link href={`/admin/portfolio/${p.id}`} className="relative block">
              <ProjectCover project={p} className={cx("aspect-[16/10] rounded-xl", !p.published && "opacity-50")} />
              {!p.published && <span className="absolute left-3 top-3 rounded-full bg-bg/80 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted backdrop-blur">szkic</span>}
            </Link>
            <div className="flex flex-1 flex-col px-3 pb-2 pt-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.title}</p>
                  <p className="text-[12.5px] text-dim">
                    {p.category} · zmieniony {date(p.updated_at)}
                  </p>
                </div>
                {p.featured && <Star size={15} className="mt-1 shrink-0 fill-fg" aria-label="Wyróżniony" />}
              </div>
              <div className="mt-auto flex items-center gap-1 pt-4">
                <Link href={`/admin/portfolio/${p.id}`} className={cx(btn.secondary, btn.sm, "flex-1")}>
                  <Pencil size={14} /> Edytuj
                </Link>
                <form action={togglePublish}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className={cx(btn.ghost, "size-9 px-0")} title={p.published ? "Ukryj" : "Opublikuj"} aria-label={p.published ? "Ukryj" : "Opublikuj"}>
                    {p.published ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </form>
                <form action={toggleFeatured}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className={cx(btn.ghost, "size-9 px-0")} title={p.featured ? "Usuń wyróżnienie" : "Wyróżnij"} aria-label={p.featured ? "Usuń wyróżnienie" : "Wyróżnij"}>
                    <Star size={16} className={cx(p.featured && "fill-fg text-fg")} />
                  </button>
                </form>
              </div>
            </div>
          </li>
        ))}
        <li>
          <Link
            href="/admin/portfolio/nowy"
            className="grid h-full min-h-64 place-items-center rounded-2xl border border-dashed border-line-strong text-muted transition-colors duration-300 hover:border-fg/40 hover:text-fg"
          >
            <span className="flex flex-col items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full border border-current">
                <Plus size={20} />
              </span>
              Nowy projekt
            </span>
          </Link>
        </li>
      </ul>
    </Page>
  );
}
