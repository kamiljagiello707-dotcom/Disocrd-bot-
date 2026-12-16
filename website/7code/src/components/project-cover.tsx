import type { Project } from "@/lib/data";
import { cx } from "./ui";

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/* Okładka projektu: wgrane zdjęcie w czerni i bieli albo generowana kompozycja typograficzna. */
export function ProjectCover({ project, className, large }: { project: Pick<Project, "title" | "category" | "cover" | "slug" | "year">; className?: string; large?: boolean }) {
  if (project.cover) {
    return (
      <div className={cx("relative overflow-hidden bg-raise", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/media/${project.cover}`}
          alt=""
          className="size-full object-cover grayscale transition-[filter,transform] duration-700 ease-out-soft group-hover:scale-[1.03] group-hover:grayscale-0"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.55),transparent_55%)]" />
      </div>
    );
  }
  const h = hash(project.slug);
  const variant = h % 3;
  const letter = project.title.trim()[0]?.toUpperCase() ?? "7";
  return (
    <div className={cx("relative isolate overflow-hidden bg-[#0b0b0b]", className)}>
      <div aria-hidden className={cx("absolute inset-0", variant === 1 ? "dot-grid" : "line-grid", "[mask-image:radial-gradient(120%_90%_at_70%_40%,#000,transparent)]")} />
      {variant === 2 && (
        <div aria-hidden className="absolute -right-[15%] -top-[30%] size-[85%] rounded-full border border-white/10 transition-transform duration-700 ease-out-soft group-hover:scale-105">
          <div className="absolute inset-[12%] rounded-full border border-white/[0.07]" />
          <div className="absolute inset-[26%] rounded-full border border-white/[0.05]" />
        </div>
      )}
      <span
        aria-hidden
        className={cx(
          "fancy absolute -bottom-[0.18em] right-[0.04em] leading-none text-transparent transition-transform duration-700 ease-out-soft group-hover:-translate-y-1 group-hover:-rotate-2",
          large ? "text-[clamp(14rem,34vw,30rem)]" : "text-[clamp(9rem,20vw,13rem)]",
        )}
        style={{ WebkitTextStroke: "1.2px rgb(255 255 255 / 0.32)" }}
      >
        {letter}
      </span>
      <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_20%_100%,rgb(255_255_255/0.07),transparent)]" />
      <div className={cx("absolute inset-x-0 top-0 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted", large ? "p-6" : "p-4")}>
        <span>{project.category}</span>
        <span>{project.year ?? ""}</span>
      </div>
      <p className={cx("absolute bottom-0 left-0 max-w-[75%] font-semibold leading-[1] tracking-[-0.04em]", large ? "p-6 text-[clamp(2rem,5vw,3.5rem)]" : "p-4 text-[clamp(1.4rem,2.6vw,1.9rem)]")}>
        {project.title}
      </p>
    </div>
  );
}
