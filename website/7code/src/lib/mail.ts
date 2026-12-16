import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { site } from "./site";

export const mailConfigured = () => Boolean(process.env.SMTP_HOST);

let transport: Transporter | null = null;
function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transport;
}

export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* Czarno-biały szablon maila, tabelki dla klientów pocztowych. */
function layout(title: string, inner: string) {
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="color-scheme" content="dark light"><title>${esc(title)}</title></head>
<body style="margin:0;background:#0a0a0a;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#ededed">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td style="padding:0 4px 24px;font-size:20px;letter-spacing:-.02em"><i style="font-family:Georgia,serif">7</i><b>code</b></td></tr>
<tr><td style="background:#141414;border:1px solid #262626;border-radius:16px;padding:32px">${inner}</td></tr>
<tr><td style="padding:20px 4px;font-size:12px;line-height:1.6;color:#6b6b6b">${esc(site.domain)} · ${esc(site.tagline)}<br>Jeśli to nie Ty, zignoruj tę wiadomość.</td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 8px;font-size:22px;letter-spacing:-.02em;color:#fff">${t}</h1>`;
const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#a3a3a3">${t}</p>`;
const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#fafafa;color:#0a0a0a;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:12px">${esc(label)}</a>`;

async function send(to: string, subject: string, html: string, text: string) {
  if (!mailConfigured()) {
    console.log(`\n[mail → ${to}] ${subject}\n${text}\n`);
    return;
  }
  await getTransport().sendMail({ from: process.env.MAIL_FROM || `${site.name} <${site.email}>`, to, subject, html, text });
}

export async function sendLoginMail(to: string, code: string, token: string) {
  const link = `${siteUrl()}/logowanie/link?t=${encodeURIComponent(token)}`;
  const spaced = code.slice(0, 3) + " " + code.slice(3);
  const html = layout(
    "Kod logowania",
    h1("Twój kod logowania") +
      p("Wpisz go na stronie. Kod działa 10 minut.") +
      `<div style="margin:8px 0 24px;padding:18px;border-radius:12px;background:#0a0a0a;border:1px solid #262626;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:32px;letter-spacing:.2em;color:#fff">${spaced}</div>` +
      p("Albo zaloguj się jednym kliknięciem:") +
      button(link, "Zaloguj się"),
  );
  await send(to, `${spaced} to Twój kod do ${site.domain}`, html, `Kod logowania: ${code}\nLink: ${link}\nKod działa 10 minut.`);
}

export async function sendOrderMail(to: string, number: string, title: string, orderId: number) {
  const link = `${siteUrl()}/panel/zamowienia/${orderId}`;
  const html = layout(
    "Zamówienie przyjęte",
    h1(`Zamówienie ${esc(number)} przyjęte`) +
      p(`Dostałem Twoje zamówienie <b style="color:#fff">${esc(title)}</b>. Odezwę się ${esc(site.responseTime)}. Status i wiadomości znajdziesz w panelu.`) +
      button(link, "Otwórz zamówienie"),
  );
  await send(to, `Zamówienie ${number} przyjęte`, html, `Zamówienie ${number} (${title}) przyjęte.\n${link}`);
}

export async function sendUpdateMail(to: string, number: string, orderId: number, headline: string, body: string) {
  const link = `${siteUrl()}/panel/zamowienia/${orderId}`;
  const html = layout(headline, h1(esc(headline)) + p(esc(body).replace(/\n/g, "<br>")) + button(link, "Otwórz zamówienie"));
  await send(to, `${number}: ${headline}`, html, `${headline}\n\n${body}\n\n${link}`);
}

export async function sendAdminMail(subject: string, body: string, path: string) {
  const admins = (process.env.ADMIN_EMAILS || "").split(",").map((x) => x.trim()).filter(Boolean);
  const link = `${siteUrl()}${path}`;
  const html = layout(subject, h1(esc(subject)) + p(esc(body).replace(/\n/g, "<br>")) + button(link, "Otwórz w panelu"));
  await Promise.all(admins.map((a) => send(a, subject, html, `${body}\n\n${link}`)));
}
