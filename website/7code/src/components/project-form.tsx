"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { saveProject, type ProjectState } from "@/actions/admin";
import type { Project } from "@/lib/data";
import { slugify } from "@/lib/format";
import { portfolioCategories } from "@/lib/site";
import { ProjectCover } from "./project-cover";
import { Switch } from "./switch";
import { btn, card, cx, field, label } from "./ui";

type Initial = Partial<Pick<Project, "id" | "title" | "slug" | "category" | "summary" | "body" | "tags" | "stack" | "stats" | "link" | "cover" | "featured" | "published" | "sort" | "year">>;

/* Formularz projektu z podglądem okładki na żywo (generowanej albo wgranej). */
export function ProjectForm({ initial = {} }: { initial?: Initial }) {
  const [state, action, pending] = useActionState<ProjectState, FormData>(saveProject, {});
  const [title, setTitle] = useState(initial.title ?? "");
  const [slug, setSlug] = useState(initial.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);
  const [category, setCategory] = useState(initial.category ?? portfolioCategories[0]);
  const [year, setYear] = useState(String(initial.year ?? new Date().getFullYear()));
  const [preview, setPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [featured, setFeatured] = useState(initial.featured ?? false);
  const [published, setPublished] = useState(initial.published ?? true);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  useEffect(() => {
    if (state.field) formRef.current?.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus();
  }, [state]);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const hasCover = !!preview || (!!initial.cover && !removeCover);
  const err = (f: string) => state.field === f;

  return (
    <form ref={formRef} action={action} className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="removeCover" value={removeCover ? "1" : ""} />

      <div className="space-y-4">
        <section className={cx(card, "space-y-5 p-5 sm:p-6")}>
          <div>
            <label className={label} htmlFor="title">
              Tytuł
            </label>
            <input id="title" name="title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={cx(field, "text-lg font-medium", err("title") && "border-fg")} placeholder="np. NightShop Tickets" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="slug">
                Adres strony
              </label>
              <div
                className={cx(
                  "flex w-full items-center rounded-xl border border-line bg-bg transition-[border-color,box-shadow] duration-200 hover:border-line-strong focus-within:border-fg/60 focus-within:shadow-[0_0_0_4px_rgb(255_255_255/0.06)]",
                  err("slug") && "border-fg",
                )}
              >
                <span className="shrink-0 pl-4 text-sm text-dim">/portfolio/</span>
                <input
                  id="slug"
                  name="slug"
                  value={effectiveSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                  }}
                  className="min-w-0 flex-1 bg-transparent py-3 pr-4 text-[15px] outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <div>
                <label className={label} htmlFor="category">
                  Kategoria
                </label>
                <select id="category" name="category" value={category} onChange={(e) => setCategory(e.target.value)} className={cx(field, "appearance-none")}>
                  {portfolioCategories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="year">
                  Rok
                </label>
                <input id="year" name="year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} className={cx(field, err("year") && "border-fg")} />
              </div>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="summary">
              Krótki opis <span className="text-dim">(lista i karta projektu)</span>
            </label>
            <textarea id="summary" name="summary" required rows={2} maxLength={280} defaultValue={initial.summary} className={cx(field, "resize-y", err("summary") && "border-fg")} />
          </div>
          <div>
            <label className={label} htmlFor="body">
              Pełny opis <span className="text-dim">(akapity oddziel pustą linią)</span>
            </label>
            <textarea id="body" name="body" rows={8} maxLength={8000} defaultValue={initial.body} className={cx(field, "resize-y leading-relaxed")} />
          </div>
        </section>

        <section className={cx(card, "grid gap-5 p-5 sm:grid-cols-2 sm:p-6")}>
          <div>
            <label className={label} htmlFor="tags">
              Tagi <span className="text-dim">(po przecinku)</span>
            </label>
            <input id="tags" name="tags" defaultValue={initial.tags?.join(", ")} className={field} placeholder="Components V2, Modale" />
          </div>
          <div>
            <label className={label} htmlFor="stack">
              Technologie <span className="text-dim">(po przecinku)</span>
            </label>
            <input id="stack" name="stack" defaultValue={initial.stack?.join(", ")} className={field} placeholder="discord.js v14, Node.js" />
          </div>
          <div>
            <label className={label} htmlFor="stats">
              Liczby <span className="text-dim">(wartość | opis, jedna na linię)</span>
            </label>
            <textarea id="stats" name="stats" rows={3} defaultValue={initial.stats?.map((s) => `${s.value} | ${s.label}`).join("\n")} className={cx(field, "resize-y font-mono text-[13px]")} placeholder={"5 | kategorie ticketów\nHTML | transkrypt"} />
          </div>
          <div className="space-y-5">
            <div>
              <label className={label} htmlFor="link">
                Link <span className="text-dim">(opcjonalnie)</span>
              </label>
              <input id="link" name="link" type="url" defaultValue={initial.link ?? ""} className={cx(field, err("link") && "border-fg")} placeholder="https://" />
            </div>
            <div>
              <label className={label} htmlFor="sort">
                Kolejność <span className="text-dim">(mniejsza = wyżej)</span>
              </label>
              <input id="sort" name="sort" type="number" defaultValue={initial.sort ?? 0} className={field} />
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
        <section className={cx(card, "p-2")}>
          <div className="group relative">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="aspect-[4/3] w-full rounded-xl object-cover grayscale" />
            ) : (
              <ProjectCover project={{ title: title || "Projekt", slug: effectiveSlug || "x", category, cover: removeCover ? null : (initial.cover ?? null), year: Number(year) || null }} className="aspect-[4/3] rounded-xl" />
            )}
          </div>
          <div className="flex gap-2 p-2 pt-3">
            <label className={cx(btn.secondary, btn.sm, "flex-1 cursor-pointer", err("cover") && "border-fg")}>
              <ImagePlus size={15} /> {hasCover ? "Zmień okładkę" : "Wgraj okładkę"}
              <input
                ref={fileRef}
                type="file"
                name="cover"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPreview(f ? URL.createObjectURL(f) : null);
                  if (f) setRemoveCover(false);
                }}
              />
            </label>
            {hasCover && (
              <button
                type="button"
                className={cx(btn.secondary, btn.sm)}
                aria-label="Usuń okładkę"
                onClick={() => {
                  if (fileRef.current) fileRef.current.value = "";
                  setPreview(null);
                  setRemoveCover(true);
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
          <p className="px-2 pb-2 text-[12px] text-dim">PNG, JPG lub WebP do 5 MB. Bez okładki strona generuje kompozycję z literą.</p>
        </section>

        <section className={cx(card, "divide-y divide-line px-5")}>
          <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
            <span>
              <span className="block text-sm font-medium">Opublikowany</span>
              <span className="block text-[12.5px] text-muted">Widoczny w portfolio</span>
            </span>
            <Switch on={published} onChange={setPublished} />
            {published && <input type="hidden" name="published" value="on" />}
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
            <span>
              <span className="block text-sm font-medium">Wyróżniony</span>
              <span className="block text-[12.5px] text-muted">Pokazuj na stronie głównej</span>
            </span>
            <Switch on={featured} onChange={setFeatured} />
            {featured && <input type="hidden" name="featured" value="on" />}
          </label>
        </section>

        {state.error && (
          <p role="alert" className="rounded-xl border border-fg/40 bg-white/[0.04] px-4 py-3 text-sm motion-safe:animate-[shake_.4s_ease-in-out]">
            {state.error}
          </p>
        )}
        <button disabled={pending} className={cx(btn.primary, "w-full")}>
          {pending && <LoaderCircle size={15} className="motion-safe:animate-spin" />}
          {initial.id ? "Zapisz zmiany" : "Dodaj projekt"}
        </button>
      </aside>
    </form>
  );
}
