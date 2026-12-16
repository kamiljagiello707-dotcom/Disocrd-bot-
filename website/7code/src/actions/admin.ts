"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { db, UPLOAD_DIR } from "@/lib/db";
import { addEvent, getOrder, markSeen, projectById } from "@/lib/data";
import { orderNo, slugify } from "@/lib/format";
import { sendUpdateMail } from "@/lib/mail";
import { allStatuses, statusName } from "@/lib/site";

async function admin() {
  const u = await getUser();
  if (!u || u.role !== "admin") throw new Error("Brak uprawnień");
  return u;
}

function refreshOrder(id: number) {
  revalidatePath(`/admin/zamowienia/${id}`);
  revalidatePath(`/panel/zamowienia/${id}`);
  revalidatePath("/admin", "layout");
  revalidatePath("/panel");
}

/* ---------- zamówienia ---------- */

export async function setStatus(form: FormData) {
  const me = await admin();
  const order = getOrder(Number(form.get("orderId")));
  const status = String(form.get("status") ?? "");
  if (!order || !(allStatuses as readonly string[]).includes(status) || order.status === status) return;
  db().prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, order.id);
  addEvent(order.id, me.id, "status", null, { from: order.status, to: status });
  markSeen(order.id, "admin");
  const headline = status === "gotowe" ? "Twój bot jest gotowy" : `Nowy status: ${statusName(status)}`;
  const body =
    status === "testy"
      ? "Bot jest gotowy do testów na twoim serwerze. Szczegóły znajdziesz w panelu."
      : status === "gotowe"
        ? "Zamówienie zakończone. Dzięki za współpracę!"
        : `Zamówienie przeszło do etapu „${statusName(status)}”.`;
  await sendUpdateMail(order.email!, orderNo(order.number), order.id, headline, body).catch(console.error);
  refreshOrder(order.id);
}

export type PriceState = { ok?: number; error?: string };

export async function setPrice(_: PriceState, form: FormData): Promise<PriceState> {
  const me = await admin();
  const order = getOrder(Number(form.get("orderId")));
  if (!order) return { error: "Nie ma takiego zamówienia." };
  const price = Number(String(form.get("price") ?? "").replace(/\s/g, "").replace(",", "."));
  const note = String(form.get("note") ?? "").trim().slice(0, 1500);
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) return { error: "Podaj kwotę w złotych." };
  const value = Math.round(price);
  const status = order.status === "nowe" ? "wycena" : order.status;
  db()
    .prepare("UPDATE orders SET price = ?, price_note = ?, price_accepted_at = NULL, status = ? WHERE id = ?")
    .run(value, note || null, status, order.id);
  addEvent(order.id, me.id, "price", null, { price: value, note });
  if (status !== order.status) addEvent(order.id, me.id, "status", null, { from: order.status, to: status });
  markSeen(order.id, "admin");
  await sendUpdateMail(
    order.email!,
    orderNo(order.number),
    order.id,
    `Wycena: ${value.toLocaleString("pl-PL")} zł`,
    `${note ? note + "\n\n" : ""}Zaakceptuj wycenę w panelu, a zacznę pracę.`,
  ).catch(console.error);
  refreshOrder(order.id);
  return { ok: Date.now() };
}

/* ---------- portfolio ---------- */

const list = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12);

const projectSchema = z.object({
  title: z.string().trim().min(2, "Tytuł jest za krótki.").max(80),
  slug: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Adres: małe litery, cyfry i myślniki."),
  category: z.string().trim().min(1).max(30),
  year: z.number().int().min(2000).max(2100).nullable(),
  summary: z.string().trim().min(10, "Dodaj krótki opis (min. 10 znaków).").max(280),
  body: z.string().trim().max(8000),
  link: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || /^https?:\/\/[^\s]+$/i.test(v), "Link musi zaczynać się od http:// lub https://"),
  sort: z.number().int().min(-1000).max(1000),
});

export type ProjectState = { error?: string; field?: string };

function sniff(buf: Buffer): "png" | "jpg" | "webp" | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function removeFile(name: string | null) {
  if (!name || !/^[a-f0-9]{16,64}\.(png|jpg|webp)$/.test(name)) return;
  await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
}

export async function saveProject(_: ProjectState, form: FormData): Promise<ProjectState> {
  await admin();
  const id = Number(form.get("id")) || null;
  const existing = id ? projectById(id) : null;
  if (id && !existing) return { error: "Projekt nie istnieje." };

  const title = String(form.get("title") ?? "");
  const yearRaw = String(form.get("year") ?? "").trim();
  const parsed = projectSchema.safeParse({
    title,
    slug: String(form.get("slug") ?? "").trim() || slugify(title),
    category: String(form.get("category") ?? ""),
    year: yearRaw ? Number(yearRaw) : null,
    summary: String(form.get("summary") ?? ""),
    body: String(form.get("body") ?? ""),
    link: String(form.get("link") ?? ""),
    sort: Number(form.get("sort") || 0),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const p = parsed.data;
  const clash = db().prepare("SELECT id FROM projects WHERE slug = ? AND id != ?").get(p.slug, id ?? 0);
  if (clash) return { error: "Projekt z takim adresem już istnieje.", field: "slug" };

  const stats = String(form.get("stats") ?? "")
    .split("\n")
    .map((line) => line.split("|").map((x) => x.trim()))
    .filter(([v, l]) => v && l)
    .slice(0, 6)
    .map(([value, label]) => ({ value: value.slice(0, 16), label: label.slice(0, 40) }));

  let cover = existing?.cover ?? null;
  const file = form.get("cover");
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: "Okładka może mieć najwyżej 5 MB.", field: "cover" };
    const buf = Buffer.from(await file.arrayBuffer());
    const ext = sniff(buf);
    if (!ext) return { error: "Okładka musi być w PNG, JPG albo WebP.", field: "cover" };
    const name = `${randomBytes(16).toString("hex")}.${ext}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), buf);
    await removeFile(cover);
    cover = name;
  } else if (form.get("removeCover") === "1") {
    await removeFile(cover);
    cover = null;
  }

  const now = Date.now();
  const values = [
    p.slug,
    p.title,
    p.category,
    p.summary,
    p.body,
    JSON.stringify(list(form.get("tags"))),
    JSON.stringify(list(form.get("stack"))),
    JSON.stringify(stats),
    p.link || null,
    cover,
    form.get("featured") === "on" ? 1 : 0,
    form.get("published") === "on" ? 1 : 0,
    p.sort,
    p.year,
    now,
  ] as const;

  if (existing) {
    db()
      .prepare(
        `UPDATE projects SET slug=?,title=?,category=?,summary=?,body=?,tags=?,stack=?,stats=?,link=?,cover=?,featured=?,published=?,sort=?,year=?,updated_at=? WHERE id=?`,
      )
      .run(...values, existing.id);
  } else {
    db()
      .prepare(
        `INSERT INTO projects (slug,title,category,summary,body,tags,stack,stats,link,cover,featured,published,sort,year,updated_at,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(...values, now);
  }
  revalidatePortfolio(existing?.slug);
  redirect(`/admin/portfolio?zapisano=${encodeURIComponent(p.title)}`);
}

function revalidatePortfolio(oldSlug?: string) {
  revalidatePath("/", "layout");
  if (oldSlug) revalidatePath(`/portfolio/${oldSlug}`);
}

export async function togglePublish(form: FormData) {
  await admin();
  db().prepare("UPDATE projects SET published = 1 - published, updated_at = ? WHERE id = ?").run(Date.now(), Number(form.get("id")));
  revalidatePortfolio();
}

export async function toggleFeatured(form: FormData) {
  await admin();
  db().prepare("UPDATE projects SET featured = 1 - featured, updated_at = ? WHERE id = ?").run(Date.now(), Number(form.get("id")));
  revalidatePortfolio();
}

export async function deleteProject(form: FormData) {
  await admin();
  const p = projectById(Number(form.get("id")));
  if (!p) return;
  db().prepare("DELETE FROM projects WHERE id = ?").run(p.id);
  await removeFile(p.cover);
  revalidatePortfolio(p.slug);
  redirect("/admin/portfolio");
}
