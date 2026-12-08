// ╭──────────────────────────────────────────────────────────╮
// │   Transkrypt ticketu – zapis rozmowy w jednym pliku HTML   │
// ╰──────────────────────────────────────────────────────────╯
// Plik otwiera się w każdej przeglądarce (bez internetu działa wszystko poza
// avatarami, emotkami i zdjęciami, które są wczytywane z Discorda).
// W pliku: informacje o tickecie, uczestnicy z liczbą wiadomości, wyszukiwarka
// z podświetlaniem, filtr po osobie (klik w uczestnika), podział na dni, odpowiedzi.
// Cała treść wiadomości jest escapowana – transkrypt nie wykona żadnego kodu z czatu.

const config = require('../config');

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hex = (n) => `#${Number(n).toString(16).padStart(6, '0')}`;
const TZ = 'Europe/Warsaw';

function formatDate(ms, style = 'f') {
  const d = new Date(ms);
  const opts = { timeZone: TZ };
  if (style === 't') Object.assign(opts, { hour: '2-digit', minute: '2-digit' });
  else if (style === 'T') Object.assign(opts, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  else if (style === 'd') Object.assign(opts, { day: '2-digit', month: '2-digit', year: 'numeric' });
  else if (style === 'D') Object.assign(opts, { day: 'numeric', month: 'long', year: 'numeric' });
  else Object.assign(opts, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('pl-PL', opts);
}

// ── Pobieranie wiadomości ────────────────────────────────────
async function fetchMessages(channel, max = 1000) {
  const all = [];
  let before;
  while (all.length < max) {
    const batch = await channel.messages.fetch({ limit: Math.min(100, max - all.length), ...(before ? { before } : {}) });
    if (!batch?.size) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return all.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
}

// ── Markdown Discorda (to, czego używają bot i gracze) ───────
function createRenderer(guild, message) {
  const userName = (id) =>
    message?.mentions?.users?.get?.(id)?.username ??
    guild?.members?.cache?.get?.(id)?.displayName ??
    guild?.client?.users?.cache?.get?.(id)?.username ??
    'użytkownik';
  const roleName = (id) => guild?.roles?.cache?.get?.(id)?.name ?? 'rola';
  const channelName = (id) => guild?.channels?.cache?.get?.(id)?.name ?? 'kanał';

  const emoji = (animated, name, id) =>
    `<img class="emoji" src="https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}?size=48" alt=":${esc(name)}:" title=":${esc(name)}:">`;

  function inline(t) {
    return t
      .replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, name, id) => emoji(a, name, id))
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(userName(id))}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, (_, id) => `<span class="mention role">@${esc(roleName(id))}</span>`)
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="mention"># ${esc(channelName(id))}</span>`)
      .replace(/&lt;t:(\d+)(?::([tTdDfFR]))?&gt;/g, (_, s, st) => `<span class="time">${esc(formatDate(Number(s) * 1000, st === 'R' ? 'f' : st))}</span>`)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler">$1</span>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  }

  function md(source) {
    const tokens = [];
    const put = (html) => `\u0000${tokens.push(html) - 1}\u0000`;
    let text = String(source ?? '');
    text = text.replace(/^# ```([^\n]+?)```$/gm, (_, c) => put(`<div class="hbox">${esc(c)}</div>`));
    text = text
      .replace(/```(?:[a-z]*\n)?([\s\S]*?)\n?```/g, (_, c) => put(`<pre>${esc(c)}</pre>`))
      .replace(/`([^`\n]+)`/g, (_, c) => put(`<code>${esc(c)}</code>`));
    text = esc(text);

    const out = [];
    let quote = null;
    const line = (l) => {
      let m;
      if ((m = l.match(/^(#{1,3}) (.*)$/))) return `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`;
      if ((m = l.match(/^-# (.*)$/))) return `<div class="sub">${inline(m[1])}</div>`;
      if ((m = l.match(/^[-*] (.*)$/))) return `<div class="li">${inline(m[1])}</div>`;
      return `<div class="l">${inline(l)}</div>`;
    };
    for (const l of text.split('\n')) {
      const m = l.match(/^&gt; ?(.*)$/);
      if (m) {
        (quote ??= []).push(line(m[1]));
        continue;
      }
      if (quote) out.push(`<div class="quote">${quote.join('')}</div>`), (quote = null);
      out.push(line(l));
    }
    if (quote) out.push(`<div class="quote">${quote.join('')}</div>`);
    return out
      .join('')
      .replace(/<div class="l">\u0000(\d+)\u0000<\/div>/g, (_, i) => tokens[i])
      .replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[i]);
  }

  // Components V2 (surowy JSON z API)
  const componentEmoji = (e) => (e ? (e.id ? emoji(e.animated, e.name, e.id) : esc(e.name)) : '');
  function component(c) {
    switch (c.type) {
      case 17:
        return `<div class="container"${c.accent_color != null ? ` style="--accent:${hex(c.accent_color)}"` : ''}>${(c.components ?? []).map(component).join('')}</div>`;
      case 10:
        return `<div class="text">${md(c.content)}</div>`;
      case 14:
        return c.divider === false ? '<div class="gap"></div>' : '<hr>';
      case 9: {
        const acc = c.accessory;
        const side =
          acc?.type === 11
            ? `<img class="thumb" src="${esc(acc.media?.url)}" alt="">`
            : acc?.type === 2
              ? `<span class="button">${componentEmoji(acc.emoji)}${esc(acc.label ?? '')}</span>`
              : '';
        return `<div class="section"><div>${(c.components ?? []).map(component).join('')}</div>${side}</div>`;
      }
      case 12:
        return `<div class="gallery">${(c.items ?? []).map((i) => `<img src="${esc(i.media?.url)}" alt="" loading="lazy">`).join('')}</div>`;
      case 13:
        return `<div class="file">📎 ${esc(String(c.file?.url ?? '').split('/').pop())}</div>`;
      case 1:
        return `<div class="row">${(c.components ?? [])
          .map((b) => {
            if (b.type === 2) return `<span class="button${b.disabled ? ' off' : ''}">${componentEmoji(b.emoji)}${esc(b.label ?? '')}</span>`;
            const def = (b.options ?? []).find((o) => o.default);
            return `<span class="select">${def ? `${componentEmoji(def.emoji)} ${esc(def.label)}` : esc(b.placeholder ?? 'Menu wyboru')} ▾</span>`;
          })
          .join('')}</div>`;
      default:
        return '';
    }
  }

  return { md, component };
}

// ── Pojedyncza wiadomość ─────────────────────────────────────
const fileSize = (bytes) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(2).replace('.', ',')} MB` : `${(Number(bytes || 0) / 1024).toFixed(2).replace('.', ',')} KB`;
const displayName = (m) => m?.member?.displayName ?? m?.author?.globalName ?? m?.author?.username ?? 'Nieznany';
const snippet = (m) => {
  const text = String(m?.content ?? '').replace(/<a?:(\w+):\d+>/g, ':$1:').replace(/\s+/g, ' ').trim();
  if (text) return text.length > 90 ? `${text.slice(0, 89)}…` : text;
  return m?.components?.length ? 'wiadomość bota' : m?.attachments?.size ? 'załącznik' : '…';
};

function renderMessage(message, guild, previous, { byId, tags }) {
  const { md, component } = createRenderer(guild, message);
  const author = message.author ?? {};
  const name = displayName(message);
  const replyTo = message.reference?.messageId ? byId.get(message.reference.messageId) : null;
  const grouped =
    !replyTo &&
    previous &&
    previous.author?.id === author.id &&
    message.createdTimestamp - previous.createdTimestamp < 7 * 60_000 &&
    !message.components?.length &&
    !previous.components?.length;

  const parts = [];
  if (message.content) parts.push(`<div class="text">${md(message.content)}</div>`);
  for (const c of message.components ?? []) parts.push(component(c.toJSON ? c.toJSON() : c));
  for (const e of message.embeds ?? []) {
    const data = e.data ?? e;
    parts.push(
      `<div class="container"${data.color != null ? ` style="--accent:${hex(data.color)}"` : ''}>${data.title ? `<h3>${esc(data.title)}</h3>` : ''}${data.description ? md(data.description) : ''}</div>`,
    );
  }
  for (const a of message.attachments?.values?.() ?? []) {
    const image = /^image\//.test(a.contentType ?? '') || /\.(png|jpe?g|gif|webp)$/i.test(a.name ?? '');
    parts.push(
      image
        ? `<a href="${esc(a.url)}" target="_blank" rel="noopener"><img class="attachment" src="${esc(a.url)}" alt="${esc(a.name)}" loading="lazy"></a>`
        : `<a class="file" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="fi">${esc(String(a.name ?? '').split('.').pop().slice(0, 4).toUpperCase() || 'PLIK')}</span><span><b>${esc(a.name)}</b><small>${esc(fileSize(a.size))}</small></span></a>`,
    );
  }

  const tag = tags[author.id];
  const avatar = author.displayAvatarURL?.({ extension: 'png', size: 64 }) ?? '';
  const reply = replyTo
    ? `<a class="reply" href="#m-${esc(replyTo.id)}"><img src="${esc(replyTo.author?.displayAvatarURL?.({ extension: 'png', size: 32 }) ?? '')}" alt=""><b>${esc(displayName(replyTo))}</b><span>${esc(snippet(replyTo))}</span></a>`
    : '';
  const head = grouped
    ? `<time class="side">${esc(formatDate(message.createdTimestamp, 't'))}</time>`
    : `${reply}<img class="avatar" src="${esc(avatar)}" alt="">
<header><b>${esc(name)}</b>${author.bot ? '<span class="badge">BOT</span>' : ''}${tag ? `<span class="tag-${esc(tag.kind)}">${esc(tag.label)}</span>` : ''}<time>${esc(formatDate(message.createdTimestamp))}</time><a class="anchor" href="#m-${esc(message.id)}" title="Link do wiadomości">#</a></header>`;
  return `<article class="msg${grouped ? ' grouped' : ''}${reply ? ' replied' : ''}" id="m-${esc(message.id)}" data-author="${esc(author.id ?? '')}">
${head}
${parts.join('\n')}
</article>`;
}

const duration = (ms) => {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} godz. ${min % 60} min`;
  return `${Math.floor(h / 24)} dni ${h % 24} godz.`;
};

// ── Cały plik ────────────────────────────────────────────────
function renderTranscript({ guild, channel, title, info = [], messages, tags = {} }) {
  const accent = hex(config.design?.accentColor ?? 0x18c470);
  const byId = new Map(messages.map((m) => [m.id, m]));

  // Uczestnicy: avatar, nazwa, liczba wiadomości
  const people = new Map();
  for (const m of messages) {
    if (!m.author) continue;
    const p = people.get(m.author.id) ?? {
      id: m.author.id,
      name: displayName(m),
      avatar: m.author.displayAvatarURL?.({ extension: 'png', size: 64 }) ?? '',
      bot: Boolean(m.author.bot),
      count: 0,
    };
    p.count++;
    people.set(m.author.id, p);
  }
  const participants = [...people.values()].sort((a, b) => a.bot - b.bot || b.count - a.count);
  const attachments = messages.reduce((n, m) => n + (m.attachments?.size ?? 0), 0);
  const first = messages[0]?.createdTimestamp;
  const last = messages.at(-1)?.createdTimestamp;

  const rows = info
    .filter(([, value]) => value)
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('');
  const stats = [
    ['Wiadomości', messages.length],
    ['Uczestnicy', participants.filter((p) => !p.bot).length],
    ['Załączniki', attachments],
    ['Czas trwania', first ? duration(last - first) : '—'],
  ]
    .map(([label, value]) => `<div><b>${esc(value)}</b><span>${esc(label)}</span></div>`)
    .join('');
  const people_html = participants
    .map((p) => {
      const tag = tags[p.id];
      return `<button type="button" class="person" data-id="${esc(p.id)}"><img src="${esc(p.avatar)}" alt=""><span><b>${esc(p.name)}</b><small>${p.bot ? 'Bot' : esc(tag?.label ?? 'Uczestnik')} · ${p.count} ${p.count === 1 ? 'wiadomość' : 'wiadomości'}</small></span></button>`;
    })
    .join('');

  let previous = null;
  let day = null;
  const body = messages
    .map((m) => {
      const d = formatDate(m.createdTimestamp, 'D');
      const sep = d !== day ? `<div class="day"><span>${esc(d)}</span></div>` : '';
      if (sep) previous = null;
      day = d;
      const html = renderMessage(m, guild, previous, { byId, tags });
      previous = m;
      return sep + html;
    })
    .join('\n');

  const icon = guild?.iconURL?.({ extension: 'png', size: 128 });
  const serverName = guild?.name ?? config.botName;
  return `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700;800&family=Noto+Sans+Mono:wght@400;700&display=swap">
<style>
:root{color-scheme:dark;--accent:${accent};--bg:#313338;--card:#2b2d31;--deep:#1e1f22;--ink:#dbdee1;--mute:#949ba4;--head:#f2f3f5;--line:#3f4147}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.4 "gg sans","Noto Sans","Segoe UI",system-ui,sans-serif}
.page{display:grid;grid-template-columns:330px minmax(0,1fr);min-height:100vh}
aside{background:var(--deep);border-right:1px solid #111214;padding:22px 20px;position:sticky;top:0;height:100vh;overflow:auto}
.brand{display:flex;align-items:center;gap:12px}
.brand .ico{width:48px;height:48px;border-radius:14px;background:${accent};color:#06231a;display:grid;place-items:center;font-weight:800;font-size:22px;overflow:hidden;flex:none}
.brand .ico img{width:100%;height:100%;object-fit:cover}
.brand b{display:block;color:var(--head);font-size:16px}
.brand small{color:var(--mute);font-size:12.5px}
.tag{display:inline-block;background:${accent};color:#06231a;font-weight:800;font-size:11px;letter-spacing:.06em;border-radius:6px;padding:2px 8px;margin:18px 0 6px}
aside h1{margin:0;font-size:22px;line-height:1.25;color:var(--head);overflow-wrap:anywhere}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0}
.stats div{background:var(--card);border-radius:8px;padding:8px 10px}
.stats b{display:block;color:var(--head);font-size:18px}
.stats span{font-size:12px;color:var(--mute)}
aside h2{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mute);margin:20px 0 8px}
dl{margin:0;padding:0;display:grid;gap:6px}
dl div{background:var(--card);border-left:3px solid ${accent};border-radius:6px;padding:6px 10px}
dt{font-size:11.5px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
dd{margin:1px 0 0;color:var(--head);font-weight:600;overflow-wrap:anywhere}
.people{display:grid;gap:4px}
.person{display:flex;align-items:center;gap:10px;width:100%;background:none;border:1px solid transparent;border-radius:8px;padding:6px 8px;color:inherit;font:inherit;text-align:left;cursor:pointer}
.person:hover{background:#2b2d31}
.person.on{background:${accent}1f;border-color:${accent}66}
.person img{width:32px;height:32px;border-radius:50%;background:#41434a;flex:none}
.person b{display:block;color:var(--head);font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.person small{font-size:12px;color:var(--mute)}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px max(3vw,16px);background:#313338ee;backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
.bar input{flex:1 1 260px;background:var(--deep);border:1px solid #111214;border-radius:8px;color:var(--ink);font:inherit;padding:9px 12px}
.bar input:focus{outline:2px solid ${accent};outline-offset:0}
.bar .count{font-size:13px;color:var(--mute);white-space:nowrap}
.bar button{background:var(--card);border:1px solid var(--line);color:var(--ink);border-radius:8px;padding:8px 12px;font:inherit;font-size:13px;cursor:pointer}
.bar button:hover{border-color:${accent}}
main{padding:8px 0 40px;max-width:1040px}
.day{display:flex;align-items:center;gap:12px;margin:22px max(3vw,16px) 4px;color:var(--mute);font-size:12px;font-weight:700}
.day::before,.day::after{content:"";flex:1;border-top:1px solid var(--line)}
.msg{position:relative;padding:4px max(3vw,16px) 4px calc(max(3vw,16px) + 56px);margin-top:14px}
.msg.grouped{margin-top:0}
.msg:hover{background:#2e3035}
.msg:target{background:${accent}1a;box-shadow:inset 3px 0 0 ${accent}}
.msg.hide{display:none}
.avatar{position:absolute;left:max(3vw,16px);top:6px;width:40px;height:40px;border-radius:50%;background:#41434a}
.replied .avatar{top:30px}
.side{position:absolute;left:max(3vw,16px);top:8px;font-size:11px;color:var(--mute);opacity:0}
.msg:hover .side{opacity:1}
header{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px}
header b{color:var(--head)}
header time{font-size:12px;color:var(--mute)}
.anchor{color:var(--mute);text-decoration:none;font-size:12px;opacity:0}
.msg:hover .anchor{opacity:1}
.badge{background:#5865f2;color:#fff;font-size:10px;font-weight:800;border-radius:4px;padding:1px 5px;align-self:center}
.tag-owner,.tag-staff{font-size:10.5px;font-weight:700;border-radius:4px;padding:1px 6px;align-self:center}
.tag-owner{background:#4e505899;color:var(--head)}
.tag-staff{background:${accent}33;color:${accent}}
.reply{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--mute);text-decoration:none;margin:0 0 2px;white-space:nowrap;overflow:hidden}
.reply img{width:16px;height:16px;border-radius:50%;background:#41434a}
.reply b{color:var(--ink);font-weight:600}
.reply span{overflow:hidden;text-overflow:ellipsis}
.reply:hover span{color:var(--ink)}
.text{overflow-wrap:anywhere}
.text h1,.text h2,.text h3{margin:6px 0 2px;color:var(--head)}
.text h1{font-size:22px}.text h2{font-size:19px}.text h3{font-size:17px}
.l{min-height:1.4em}
.sub{font-size:12.5px;color:var(--mute)}
.li{position:relative;padding-left:1.2em}
.li::before{content:"•";position:absolute;left:.35em;color:var(--mute)}
.quote{border-left:4px solid #4e5058;border-radius:3px;padding:0 8px 0 12px;margin:2px 0}
.hbox{font-family:"Noto Sans Mono",Consolas,monospace;font-size:19px;font-weight:700;color:var(--head);background:#232428;border:1px solid #1a1b1e;border-radius:6px;padding:18px 12px 10px;overflow-wrap:anywhere}
code{font-family:Consolas,"Noto Sans Mono",monospace;font-size:.85em;background:var(--deep);border-radius:4px;padding:.1em .3em}
pre{font-family:Consolas,"Noto Sans Mono",monospace;font-size:13px;background:var(--deep);border:1px solid #111214;border-radius:4px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere}
.emoji{width:1.35em;height:1.35em;vertical-align:-.3em;object-fit:contain}
.mention{background:#5865f24d;color:#dee0fc;border-radius:3px;padding:0 2px;font-weight:500}
.mention.role{background:${accent}33;color:${accent}}
.time{background:#4e505866;border-radius:3px;padding:0 3px}
.spoiler{background:#1e1f22;color:transparent;border-radius:3px}
.spoiler:hover{color:inherit}
mark{background:${accent}55;color:var(--head);border-radius:2px}
a{color:#00a8fc}
.container{max-width:600px;margin-top:4px;background:var(--card);border:1px solid #393b41;border-radius:8px;padding:12px 16px 12px 18px;box-shadow:inset 4px 0 0 var(--accent)}
.container hr{border:0;border-top:1px solid #4e50587a;margin:8px 0}
.gap{height:8px}
.section{display:flex;gap:12px;align-items:flex-start}
.section>div{flex:1}
.thumb{width:80px;height:80px;border-radius:8px;object-fit:cover;background:#41434a}
.gallery img,.attachment{display:block;max-width:100%;max-height:360px;border-radius:8px;margin-top:4px}
.row{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.button,.select{display:inline-flex;align-items:center;gap:6px;background:#4e5058;color:#fff;border-radius:6px;padding:5px 12px;font-size:14px}
.button.off{opacity:.5}
.select{background:var(--deep);border:1px solid #111214;width:100%;justify-content:space-between}
.file{display:inline-flex;align-items:center;gap:10px;background:var(--card);border:1px solid #393b41;border-radius:8px;padding:10px 14px;margin-top:4px;text-decoration:none;color:var(--ink);max-width:420px}
.file .fi{background:${accent};color:#06231a;font:800 10px/1 "Noto Sans Mono",monospace;border-radius:4px;padding:10px 5px;flex:none}
.file b{display:block;color:#00a8fc;font-weight:500;overflow-wrap:anywhere}
.file small{color:var(--mute);font-size:12px}
.empty{padding:30px max(3vw,16px);color:var(--mute);display:none}
footer{color:var(--mute);font-size:12px;padding:18px max(3vw,16px);border-top:1px solid var(--line)}
@media(max-width:900px){.page{grid-template-columns:minmax(0,1fr)}aside{position:static;height:auto;border-right:0;border-bottom:1px solid #111214}.stats{grid-template-columns:repeat(4,1fr)}}
@media(max-width:520px){.stats{grid-template-columns:1fr 1fr}.msg{padding-left:calc(16px + 48px)}.avatar{width:36px;height:36px}}
@media print{.bar{display:none}aside{position:static;height:auto}.page{display:block}}
</style>
</head>
<body>
<div class="page">
<aside>
<div class="brand"><div class="ico">${icon ? `<img src="${esc(icon)}" alt="">` : esc(serverName.slice(0, 1).toUpperCase())}</div><div><b>${esc(serverName)}</b><small>#${esc(channel?.name ?? 'ticket')}</small></div></div>
<span class="tag">TRANSKRYPT</span>
<h1>${esc(title)}</h1>
<div class="stats">${stats}</div>
${rows ? `<h2>Informacje</h2><dl>${rows}</dl>` : ''}
<h2>Uczestnicy</h2>
<div class="people">${people_html || '<small style="color:var(--mute)">Brak</small>'}</div>
</aside>
<div>
<div class="bar"><input id="q" type="search" placeholder="Szukaj w rozmowie..." aria-label="Szukaj w rozmowie"><span class="count" id="count">${messages.length} wiadomości</span><button type="button" id="reset" hidden>Pokaż wszystko</button></div>
<main id="list">
${body || ''}
<p class="empty" id="empty"${body ? '' : ' style="display:block"'}>Brak wiadomości.</p>
</main>
<footer>Wygenerowano automatycznie przez bota ${esc(config.botName)} · ${esc(formatDate(Date.now()))}${first ? ` · rozmowa od ${esc(formatDate(first))} do ${esc(formatDate(last))}` : ''}</footer>
</div>
</div>
<script>
(() => {
  const q = document.getElementById('q'), count = document.getElementById('count'), reset = document.getElementById('reset'), empty = document.getElementById('empty');
  const msgs = [...document.querySelectorAll('.msg')], days = [...document.querySelectorAll('.day')], people = [...document.querySelectorAll('.person')];
  const total = msgs.length;
  let who = null;
  const unmark = (el) => el.querySelectorAll('mark').forEach((m) => m.replaceWith(document.createTextNode(m.textContent)));
  function mark(el, term) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) if (walk.currentNode.nodeValue.toLowerCase().includes(term)) nodes.push(walk.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue, lower = text.toLowerCase(), frag = document.createDocumentFragment();
      let i = 0, j;
      while ((j = lower.indexOf(term, i)) !== -1) {
        frag.append(text.slice(i, j));
        const m = document.createElement('mark');
        m.textContent = text.slice(j, j + term.length);
        frag.append(m);
        i = j + term.length;
      }
      frag.append(text.slice(i));
      node.replaceWith(frag);
    }
  }
  function apply() {
    const term = q.value.trim().toLowerCase();
    let shown = 0;
    for (const el of msgs) {
      unmark(el);
      const ok = (!who || el.dataset.author === who) && (!term || el.textContent.toLowerCase().includes(term));
      el.classList.toggle('hide', !ok);
      if (ok) { shown++; if (term) mark(el, term); }
    }
    for (const d of days) {
      let n = d.nextElementSibling, any = false;
      while (n && !n.classList.contains('day')) { if (n.classList.contains('msg') && !n.classList.contains('hide')) { any = true; break; } n = n.nextElementSibling; }
      d.style.display = any ? '' : 'none';
    }
    const filtered = term || who;
    count.textContent = filtered ? 'Pokazano ' + shown + ' z ' + total : total + ' wiadomości';
    reset.hidden = !filtered;
    empty.style.display = shown ? 'none' : 'block';
    if (!shown) empty.textContent = 'Nic nie znaleziono.';
    people.forEach((p) => p.classList.toggle('on', p.dataset.id === who));
  }
  let t;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 120); });
  people.forEach((p) => p.addEventListener('click', () => { who = who === p.dataset.id ? null : p.dataset.id; apply(); }));
  reset.addEventListener('click', () => { q.value = ''; who = null; apply(); });
})();
</script>
</body>
</html>`;
}

/**
 * Tworzy transkrypt kanału.
 * tags – oznaczenia osób, np. { [id]: { label: 'Klient', kind: 'owner' } } (kind: owner | staff)
 * @returns {Promise<{ name: string, html: string, count: number }>}
 */
async function createTranscript(channel, { title, fileName, info, tags, max = 1000 }) {
  const messages = await fetchMessages(channel, max);
  const html = renderTranscript({ guild: channel.guild, channel, title, info, messages, tags });
  return { name: fileName, html, count: messages.length };
}

module.exports = { createTranscript, renderTranscript, fetchMessages, formatDate };
