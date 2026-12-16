"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clientInfo, createSession, currentSessionId, destroySession, getUser, issueLoginCode, normalizeEmail, safeNext,
  upsertUser, verifyLoginCode, verifyLoginToken,
} from "@/lib/auth";
import { mailConfigured, sendLoginMail } from "@/lib/mail";
import { db } from "@/lib/db";

export type LoginState = {
  step: "email" | "code";
  email?: string;
  error?: string;
  devCode?: string;
  sentAt?: number;
};

const emailSchema = z.email("Wpisz poprawny adres e-mail.").max(160);

export async function requestCode(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(normalizeEmail(String(form.get("email") ?? "")));
  if (!parsed.success) return { step: "email", error: parsed.error.issues[0].message };
  const email = parsed.data;
  const { ip } = await clientInfo();
  const r = issueLoginCode(email, ip, safeNext(String(form.get("next") ?? "")));
  if (!r.ok) {
    // ponowne wysłanie z ekranu kodu zostaje na ekranie kodu
    return { step: form.get("resend") ? "code" : "email", email, error: r.error };
  }
  try {
    await sendLoginMail(email, r.code, r.token);
  } catch (e) {
    console.error("[mail]", e);
    return { step: "email", email, error: "Nie udało się wysłać maila. Spróbuj ponownie za chwilę." };
  }
  const dev = !mailConfigured() && process.env.NODE_ENV !== "production";
  return { step: "code", email, sentAt: Date.now(), devCode: dev ? r.code : undefined };
}

export async function verifyCode(_: LoginState, form: FormData): Promise<LoginState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  if (!emailSchema.safeParse(email).success) return { step: "email", error: "Wpisz e-mail jeszcze raz." };
  if (code.length !== 6) return { step: "code", email, error: "Kod ma 6 cyfr." };
  const r = verifyLoginCode(email, code);
  if (!r.ok) return { step: "code", email, error: r.error };
  const user = upsertUser(email);
  await createSession(user.id);
  redirect(r.next || (user.role === "admin" ? "/admin" : "/panel"));
}

export async function loginWithToken(form: FormData) {
  const token = String(form.get("token") ?? "");
  const r = token ? verifyLoginToken(token) : null;
  if (!r) redirect("/logowanie?blad=link");
  const user = upsertUser(r.email);
  await createSession(user.id);
  redirect(r.next || (user.role === "admin" ? "/admin" : "/panel"));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function logoutOtherSessions() {
  const user = await getUser();
  if (!user) redirect("/logowanie");
  const sid = await currentSessionId();
  db().prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?").run(user.id, sid ?? "");
  revalidatePath("/panel/ustawienia");
}

/* Jeden punkt wejścia dla formularza logowania (wysłanie kodu, ponowne wysłanie, weryfikacja). */
export async function loginAction(prev: LoginState, form: FormData): Promise<LoginState> {
  if (form.get("intent") === "verify") return verifyCode(prev, form);
  return requestCode(prev, form);
}
