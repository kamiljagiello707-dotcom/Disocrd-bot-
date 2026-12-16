import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { deleteProject } from "@/actions/admin";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Page } from "@/components/page";
import { ProjectForm } from "@/components/project-form";
import { btn, cx } from "@/components/ui";
import { projectById } from "@/lib/data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = projectById(Number((await params).id));
  return { title: p ? `Edycja: ${p.title}` : "Projekt" };
}

export default async function EditProject({ params }: Props) {
  const p = projectById(Number((await params).id));
  if (!p) notFound();
  return (
    <Page>
      <Link href="/admin/portfolio" className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" /> Portfolio
      </Link>
      <div className="mb-8 mt-5 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(1.75rem,3.6vw,2.6rem)] font-semibold tracking-[-0.04em]">
          {p.title}
          <span className="fancy text-muted">.</span>
        </h1>
        <div className="flex gap-2">
          <Link href={`/portfolio/${p.slug}`} target="_blank" className={cx(btn.secondary, btn.sm)}>
            Podgląd <ArrowUpRight size={14} />
          </Link>
          <form action={deleteProject}>
            <input type="hidden" name="id" value={p.id} />
            <ConfirmSubmit className={cx(btn.danger, btn.sm)} confirm="Usunąć na zawsze?">
              Usuń
            </ConfirmSubmit>
          </form>
        </div>
      </div>
      <ProjectForm initial={p} />
    </Page>
  );
}
