import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const SESSION_COOKIE = "7c_session";
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const CODE_COOLDOWN_S = 45;
const MAX_ATTEMPTS = 5;

export type User = {
  id: number;
  email: string;
  name: string | null;
  discord: string | null;
  role: "client" | "admin";
};

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("Ustaw AUTH_SECRET (min. 16 znaków) w .env");
    return "dev-secret-7code-nie-uzywac-na-produkcji";
  }
  return s;
}

const sha = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("hex");

export function normalizeEmail(e: string) {
  return e.trim().toLowerCase();
}

export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((x) => normalizeEmail(x))
    .filter(Boolean)
    .includes(normalizeEmail(email));
}

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  return { ip, ua: (h.get("user-agent") || "").slice(0, 200) };
}

/* ---------- kody logowania ---------- */

export type IssueResult =
  | { ok: true; code: string; token: string }
  | { ok: false; error: string; retryIn?: number };

export function issueLoginCode(email: string, ip: string, nextPath: string | null): IssueResult {
  const d = db();
  const now = Date.now();
  const last = d
    .prepare("SELECT created_at FROM login_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1")
    .get(email) as { created_at: number } | undefined;
  if (last && now - last.created_at < CODE_COOLDOWN_S * 1000) {
    const retryIn = Math.ceil((CODE_COOLDOWN_S * 1000 - (now - last.created_at)) / 1000);
    return { ok: false, error: `Nowy kod możesz wysłać za ${retryIn} s.`, retryIn };
  }
  if (ip) {
    const n = d
      .prepare("SELECT COUNT(*) c FROM login_codes WHERE ip = ? AND created_at > ?")
      .get(ip, now - 15 * 60_000) as { c: number };
    if (n.c >= 8) return { ok: false, error: "Za dużo prób z tego adresu. Spróbuj za kilkanaście minut." };
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const token = crypto.randomBytes(32).toString("base64url");
  d.prepare("UPDATE login_codes SET used_at = ? WHERE email = ? AND used_at IS NULL").run(now, email);
  d.prepare(
    `INSERT INTO login_codes (email, code_hash, token_hash, next_path, expires_at, created_at, ip)
     VALUES (?,?,?,?,?,?,?)`,
  ).run(email, sha(`${email}:${code}`), sha(token), nextPath, now + CODE_MINUTES * 60_000, now, ip || null);
  return { ok: true, code, token };
}

type CodeRow = { id: number; email: string; code_hash: string; attempts: number; expires_at: number; next_path: string | null };

export function verifyLoginCode(email: string, code: string): { ok: true; next: string | null } | { ok: false; error: string } {
  const d = db();
  const row = d
    .prepare("SELECT * FROM login_codes WHERE email = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1")
    .get(email) as CodeRow | undefined;
  if (!row || row.expires_at < Date.now()) return { ok: false, error: "Kod wygasł. Wyślij nowy." };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, error: "Za dużo błędnych prób. Wyślij nowy kod." };
  const good = crypto.timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(sha(`${email}:${code}`)));
  if (!good) {
    d.prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?").run(row.id);
    const left = MAX_ATTEMPTS - row.attempts - 1;
    return { ok: false, error: left > 0 ? `Zły kod. Zostało prób: ${left}.` : "Za dużo błędnych prób. Wyślij nowy kod." };
  }
  d.prepare("UPDATE login_codes SET used_at = ? WHERE id = ?").run(Date.now(), row.id);
  return { ok: true, next: row.next_path };
}

export function verifyLoginToken(token: string): { email: string; next: string | null } | null {
  const d = db();
  const row = d
    .prepare("SELECT * FROM login_codes WHERE token_hash = ? AND used_at IS NULL")
    .get(sha(token)) as CodeRow | undefined;
  if (!row || row.expires_at < Date.now()) return null;
  d.prepare("UPDATE login_codes SET used_at = ? WHERE id = ?").run(Date.now(), row.id);
  return { email: row.email, next: row.next_path };
}

/* ---------- użytkownicy i sesje ---------- */

export function upsertUser(email: string): User {
  const d = db();
  const now = Date.now();
  const role = isAdminEmail(email) ? "admin" : "client";
  d.prepare(
    `INSERT INTO users (email, role, created_at, last_login_at) VALUES (?,?,?,?)
     ON CONFLICT(email) DO UPDATE SET last_login_at = excluded.last_login_at,
       role = CASE WHEN excluded.role = 'admin' THEN 'admin' ELSE users.role END`,
  ).run(email, role, now, now);
  return d.prepare("SELECT id,email,name,discord,role FROM users WHERE email = ?").get(email) as User;
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = Date.now();
  const { ip, ua } = await clientInfo();
  db()
    .prepare("INSERT INTO sessions (id,user_id,created_at,last_seen_at,expires_at,user_agent,ip) VALUES (?,?,?,?,?,?,?)")
    .run(sha(token), userId, now, now, now + SESSION_DAYS * 86_400_000, ua, ip || null);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE id = ?").run(sha(token));
  jar.delete(SESSION_COOKIE);
}

export async function currentSessionId() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha(token) : null;
}

/* Jedno odczytanie sesji na żądanie (React cache). */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const d = db();
  const id = sha(token);
  const row = d
    .prepare(
      `SELECT u.id,u.email,u.name,u.discord,u.role,s.expires_at,s.last_seen_at FROM sessions s
       JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    )
    .get(id) as (User & { expires_at: number; last_seen_at: number }) | undefined;
  if (!row) return null;
  const now = Date.now();
  if (row.expires_at < now) {
    d.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    return null;
  }
  if (now - row.last_seen_at > 10 * 60_000) {
    d.prepare("UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE id = ?").run(now, now + SESSION_DAYS * 86_400_000, id);
  }
  return { id: row.id, email: row.email, name: row.name, discord: row.discord, role: row.role };
});

export async function requireUser(next = "/panel") {
  const u = await getUser();
  if (!u) redirect(`/logowanie?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin() {
  const u = await requireUser("/admin");
  if (u.role !== "admin") redirect("/panel");
  return u;
}

export function safeNext(p: string | null | undefined) {
  if (!p || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\")) return null;
  return p.slice(0, 200);
}

export function displayName(u: Pick<User, "name" | "email">) {
  return u.name?.trim() || u.email.split("@")[0];
}
