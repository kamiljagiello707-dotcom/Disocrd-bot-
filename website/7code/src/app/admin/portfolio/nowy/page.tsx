import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Page } from "@/components/page";
import { ProjectForm } from "@/components/project-form";

export const metadata: Metadata = { title: "Nowy projekt" };

export default function NewProject() {
  return (
    <Page>
      <Link href="/admin/portfolio" className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft size={15} className="transition-transform duration-300 group-hover:-translate-x-0.5" /> Portfolio
      </Link>
      <h1 className="mb-8 mt-5 text-[clamp(1.75rem,3.6vw,2.6rem)] font-semibold tracking-[-0.04em]">
        Nowy projekt<span className="fancy text-muted">.</span>
      </h1>
      <ProjectForm />
    </Page>
  );
}
