"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, tx } from "@/lib/db";
import { getUser, displayName } from "@/lib/auth";
import { addEvent, getOrder, markSeen } from "@/lib/data";
import { botTypes, budgets, deadlines, estimate, features } from "@/lib/site";
import { orderNo } from "@/lib/format";
import { sendAdminMail, sendOrderMail, sendUpdateMail } from "@/lib/mail";
import { discordNotify } from "@/lib/notify";

const ids = <T extends { id: string }>(a: T[]) => a.map((x) => x.id) as [string, ...string[]];

const orderSchema = z.object({
  type: z.enum(ids(botTypes), "Wybierz typ bota."),
  features: z.array(z.enum(ids(features))).max(features.length).default([]),
  hosting: z.boolean().default(false),
  budget: z.enum(ids(budgets), "Wybierz budżet."),
  deadline: z.enum(ids(deadlines), "Wybierz termin."),
  title: z.string().trim().min(3, "Nazwij projekt (min. 3 znaki).").max(80, "Nazwa jest za długa."),
  description: z.string().trim().min(20, "Opisz bota trochę dokładniej (min. 20 znaków).").max(4000, "Opis jest za długi."),
  discord: z.string().trim().max(40, "Za długi nick.").optional().default(""),
  serverSize: z.enum(["", "do-100", "100-1000", "1000-10000", "10000+"]).optional().default(""),
  name: z.string().trim().max(60).optional().default(""),
});

export type OrderInput = z.input<typeof orderSchema>;
export type CreateOrderResult =
  | { ok: true; id: number }
  | { ok: false; needLogin?: boolean; error?: string; fields?: Record<string, string> };

export async function createOrder(input: OrderInput): Promise<CreateOrderResult> {
  const user = await getUser();
  if (!user) return { ok: false, needLogin: true };

  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Popraw zaznaczone pola.", fields };
  }
  const o = parsed.data;

  // limit spamu: max 5 nowych zamówień na dobę
  const recent = db().prepare("SELECT COUNT(*) c FROM orders WHERE user_id = ? AND created_at > ?").get(user.id, Date.now() - 86_400_000) as { c: number };
  if (recent.c >= 5) return { ok: false, error: "Za dużo zamówień w ciągu doby. Napisz do mnie, jeśli potrzebujesz więcej." };

  const est = estimate(o.type, o.features, o.deadline, o.hosting);
  const now = Date.now();
  const { id, number } = tx(() => {
    const max = db().prepare("SELECT COALESCE(MAX(number), 0) m FROM orders").get() as { m: number };
    const number = max.m + 1;
    const r = db()
      .prepare(
        `INSERT INTO orders (number,user_id,title,bot_type,features,hosting,budget,deadline,description,discord,server_size,
          estimate_min,estimate_max,status,created_at,updated_at,client_seen_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'nowe',?,?,?)`,
      )
      .run(
        number, user.id, o.title, o.type, JSON.stringify(o.features), o.hosting ? 1 : 0, o.budget, o.deadline,
        o.description, o.discord || null, o.serverSize || null, est?.min ?? null, est?.max ?? null, now, now, now,
      );
    const id = Number(r.lastInsertRowid);
    db().prepare("INSERT INTO order_events (order_id, author_id, kind, body, meta, created_at) VALUES (?,?,?,?,?,?)").run(id, user.id, "created", null, "{}", now);
    if (o.name && !user.name) db().prepare("UPDATE users SET name = ? WHERE id = ?").run(o.name, user.id);
    if (o.discord && !user.discord) db().prepare("UPDATE users SET discord = ? WHERE id = ?").run(o.discord, user.id);
    return { id, number };
  });

  const no = orderNo(number);
  const typeName = botTypes.find((b) => b.id === o.type)?.name ?? o.type;
  await Promise.allSettled([
    sendOrderMail(user.email, no, o.title, id),
    sendAdminMail(`Nowe zamówienie ${no}: ${o.title}`, `${typeName}\nOd: ${user.email}${o.discord ? ` (${o.discord})` : ""}\n\n${o.description}`, `/admin/zamowienia/${id}`),
    discordNotify(`Nowe zamówienie ${no}`, `**${o.title}**\n${o.description.slice(0, 600)}`, `/admin/zamowienia/${id}`, [
      { name: "Typ", value: typeName },
      { name: "Budżet", value: budgets.find((b) => b.id === o.budget)?.name ?? "-" },
      { name: "Termin", value: deadlines.find((d) => d.id === o.deadline)?.name ?? "-" },
      { name: "Klient", value: o.discord || user.email },
    ]),
  ]);

  revalidatePath("/panel");
  revalidatePath("/admin");
  return { ok: true, id };
}

/* ---------- wątek zamówienia ---------- */

export type MessageState = { error?: string; ok?: number };

export async function sendMessage(_: MessageState, form: FormData): Promise<MessageState> {
  const user = await getUser();
  if (!user) return { error: "Sesja wygasła. Zaloguj się ponownie." };
  const orderId = Number(form.get("orderId"));
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Wiadomość jest pusta." };
  if (body.length > 4000) return { error: "Wiadomość jest za długa (max 4000 znaków)." };
  const order = getOrder(orderId);
  const isAdmin = user.role === "admin";
  if (!order || (!isAdmin && order.user_id !== user.id)) return { error: "Nie ma takiego zamówienia." };

  addEvent(orderId, user.id, "message", body);
  markSeen(orderId, isAdmin ? "admin" : "client");
  const no = orderNo(order.number);
  if (isAdmin) {
    await sendUpdateMail(order.email!, no, orderId, "Nowa wiadomość w zamówieniu", body).catch(console.error);
  } else {
    await Promise.allSettled([
      sendAdminMail(`${no}: wiadomość od ${displayName(user)}`, body, `/admin/zamowienia/${orderId}`),
      discordNotify(`Wiadomość w ${no}`, body, `/admin/zamowienia/${orderId}`, [{ name: "Od", value: user.discord || user.email }]),
    ]);
  }
  revalidatePath(`/panel/zamowienia/${orderId}`);
  revalidatePath(`/admin/zamowienia/${orderId}`);
  return { ok: Date.now() };
}

export async function acceptPrice(form: FormData) {
  const user = await getUser();
  const order = getOrder(Number(form.get("orderId")));
  if (!user || !order || order.user_id !== user.id) return;
  if (order.price == null || order.price_accepted_at || order.status !== "wycena") return;
  db().prepare("UPDATE orders SET price_accepted_at = ?, status = 'realizacja' WHERE id = ?").run(Date.now(), order.id);
  addEvent(order.id, user.id, "accepted", null, { price: order.price });
  const no = orderNo(order.number);
  await Promise.allSettled([
    sendAdminMail(`${no}: wycena zaakceptowana`, `${order.title}\nKwota: ${order.price} zł`, `/admin/zamowienia/${order.id}`),
    discordNotify(`${no}: wycena zaakceptowana`, `${order.title} · ${order.price} zł`, `/admin/zamowienia/${order.id}`),
  ]);
  revalidatePath(`/panel/zamowienia/${order.id}`);
  revalidatePath("/panel");
}

export async function cancelOrder(form: FormData) {
  const user = await getUser();
  const order = getOrder(Number(form.get("orderId")));
  if (!user || !order || order.user_id !== user.id) return;
  if (!["nowe", "wycena"].includes(order.status)) return;
  db().prepare("UPDATE orders SET status = 'anulowane' WHERE id = ?").run(order.id);
  addEvent(order.id, user.id, "status", null, { from: order.status, to: "anulowane" });
  await sendAdminMail(`${orderNo(order.number)}: anulowane przez klienta`, order.title, `/admin/zamowienia/${order.id}`).catch(console.error);
  revalidatePath(`/panel/zamowienia/${order.id}`);
  revalidatePath("/panel");
}

/* ---------- profil ---------- */

export type ProfileState = { ok?: number; error?: string };

export async function updateProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await getUser();
  if (!user) return { error: "Zaloguj się ponownie." };
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const discord = String(form.get("discord") ?? "").trim().slice(0, 40);
  db().prepare("UPDATE users SET name = ?, discord = ? WHERE id = ?").run(name || null, discord || null, user.id);
  revalidatePath("/panel", "layout");
  return { ok: Date.now() };
}
