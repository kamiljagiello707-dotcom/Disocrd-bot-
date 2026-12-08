// ╭──────────────────────────────────────────────────────────╮
// │   Transkrypt ticketu – zapis rozmowy w jednym pliku HTML   │
// ╰──────────────────────────────────────────────────────────╯
// Plik otwiera się w każdej przeglądarce (bez internetu działa wszystko poza
// avatarami, emotkami i zdjęciami, które są wczytywane z Discorda).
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
function renderMessage(message, guild, previous) {
  const { md, component } = createRenderer(guild, message);
  const author = message.author ?? {};
  const name = message.member?.displayName ?? author.globalName ?? author.username ?? 'Nieznany';
  const grouped =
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
  const attachments = [...(message.attachments?.values?.() ?? [])];
  for (const a of attachments) {
    const image = /^image\//.test(a.contentType ?? '') || /\.(png|jpe?g|gif|webp)$/i.test(a.name ?? '');
    parts.push(
      image
        ? `<a href="${esc(a.url)}" target="_blank" rel="noopener"><img class="attachment" src="${esc(a.url)}" alt="${esc(a.name)}" loading="lazy"></a>`
        : `<a class="file" href="${esc(a.url)}" target="_blank" rel="noopener">📎 ${esc(a.name)}</a>`,
    );
  }

  const avatar = author.displayAvatarURL?.({ extension: 'png', size: 64 }) ?? '';
  return `<article class="msg${grouped ? ' grouped' : ''}">
${grouped ? `<time class="side">${esc(formatDate(message.createdTimestamp, 't'))}</time>` : `<img class="avatar" src="${esc(avatar)}" alt="">
<header><b>${esc(name)}</b>${author.bot ? '<span class="badge">BOT</span>' : ''}<time>${esc(formatDate(message.createdTimestamp))}</time></header>`}
${parts.join('\n')}
</article>`;
}

// ── Cały plik ────────────────────────────────────────────────
function renderTranscript({ guild, channel, title, info = [], messages }) {
  const accent = hex(config.design?.accentColor ?? 0xf2b408);
  const participants = new Map();
  for (const m of messages) if (m.author && !m.author.bot) participants.set(m.author.id, m.member?.displayName ?? m.author.username);

  const rows = [
    ...info,
    ['Wiadomości', String(messages.length)],
    ['Uczestnicy', [...participants.values()].join(', ') || '—'],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('');

  let previous = null;
  const body = messages
    .map((m) => {
      const html = renderMessage(m, guild, previous);
      previous = m;
      return html;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700;800&family=Noto+Sans+Mono:wght@400;700&display=swap">
<style>
:root{color-scheme:dark;--accent:${accent};--bg:#313338;--card:#2b2d31;--deep:#1e1f22;--ink:#dbdee1;--mute:#949ba4;--head:#f2f3f5}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.4 "gg sans","Noto Sans","Segoe UI",system-ui,sans-serif}
.top{background:var(--deep);border-bottom:3px solid ${accent};padding:22px max(4vw,16px)}
.top h1{margin:0 0 4px;font-size:clamp(22px,3.5vw,30px);color:var(--head)}
.top p{margin:0;color:var(--mute)}
.top .tag{display:inline-block;background:${accent};color:#1e1f22;font-weight:800;font-size:12px;letter-spacing:.04em;border-radius:6px;padding:2px 8px;margin-bottom:10px}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:18px 0 0;padding:0}
dl div{background:var(--card);border-left:3px solid ${accent};border-radius:6px;padding:8px 12px}
dt{font-size:12px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
dd{margin:2px 0 0;color:var(--head);font-weight:600;overflow-wrap:anywhere}
main{padding:12px 0 40px;max-width:1000px}
.msg{position:relative;padding:4px max(4vw,16px) 4px calc(max(4vw,16px) + 56px);margin-top:14px}
.msg.grouped{margin-top:0}
.msg:hover{background:#2e3035}
.avatar{position:absolute;left:max(4vw,16px);top:6px;width:40px;height:40px;border-radius:50%;background:#41434a}
.side{position:absolute;left:max(4vw,16px);top:8px;font-size:11px;color:var(--mute);opacity:0}
.msg:hover .side{opacity:1}
header{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px}
header b{color:var(--head)}
header time{font-size:12px;color:var(--mute)}
.badge{background:${accent};color:#1e1f22;font-size:10px;font-weight:800;border-radius:4px;padding:1px 5px;align-self:center}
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
.file{display:inline-block;background:var(--card);border:1px solid #393b41;border-radius:8px;padding:10px 14px;margin-top:4px}
footer{color:var(--mute);font-size:12px;padding:18px max(4vw,16px);border-top:1px solid #3f4147}
</style>
</head>
<body>
<section class="top">
<span class="tag">TRANSKRYPT</span>
<h1>${esc(title)}</h1>
<p>${esc(guild?.name ?? config.botName)} · #${esc(channel?.name ?? 'ticket')}</p>
<dl>${rows}</dl>
</section>
<main>
${body || '<p style="padding:0 16px;color:var(--mute)">Brak wiadomości.</p>'}
</main>
<footer>Wygenerowano automatycznie przez bota ${esc(config.botName)} · ${esc(formatDate(Date.now()))}</footer>
</body>
</html>`;
}

/**
 * Tworzy transkrypt kanału.
 * @returns {Promise<{ name: string, html: string, count: number }>}
 */
async function createTranscript(channel, { title, fileName, info, max = 1000 }) {
  const messages = await fetchMessages(channel, max);
  const html = renderTranscript({ guild: channel.guild, channel, title, info, messages });
  return { name: fileName, html, count: messages.length };
}

module.exports = { createTranscript, renderTranscript, fetchMessages, formatDate };
