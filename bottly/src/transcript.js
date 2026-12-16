// Transkrypt ticketu: jeden plik HTML w stylu Discorda (awatary, kolory ról, wzmianki, emotki, załączniki, karty V2).
const { AttachmentBuilder } = require('discord.js');
const config = require('./config');

const M = config.marka;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (n) => `#${Number(n || 0).toString(16).padStart(6, '0')}`;
const fmt = (d) =>
  new Date(d).toLocaleString('pl-PL', { timeZone: M.strefa, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Pobiera wszystkie wiadomości kanału (od najstarszej), max `limit`. */
async function zbierzWiadomosci(kanal, limit = 3000) {
  const wszystkie = [];
  let przed;
  while (wszystkie.length < limit) {
    const paczka = await kanal.messages.fetch({ limit: 100, ...(przed ? { before: przed } : {}) });
    if (!paczka.size) break;
    wszystkie.push(...paczka.values());
    przed = paczka.last().id;
    if (paczka.size < 100) break;
  }
  return wszystkie.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
}

function splaszcz(komponenty, out = []) {
  for (const c of komponenty || []) {
    if (c.type === 10 && c.content) out.push({ k: 'text', content: c.content });
    else if (c.type === 14) out.push({ k: 'sep' });
    else if (c.type === 12) for (const it of c.items || []) out.push({ k: 'img', url: it.media?.url });
    else if (c.type === 9) {
      out.push({ k: 'section', items: splaszcz(c.components), thumb: c.accessory?.media?.url });
      continue;
    } else if ([3, 5, 6, 7, 8].includes(c.type)) out.push({ k: 'select', label: c.placeholder || 'Menu' });
    else if (c.type === 2) out.push({ k: 'button', label: `${c.emoji?.name && !c.emoji?.id ? `${c.emoji.name} ` : ''}${c.label || ''}`, emoji: c.emoji?.id, style: c.style });
    if (c.type === 17) out.push({ k: 'container', color: c.accent_color, items: splaszcz(c.components) });
    else if (c.components && c.type !== 9) splaszcz(c.components, out);
  }
  return out;
}

function markdown(ctx) {
  const inline = (s) => {
    let h = esc(s);
    const kody = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => {
      kody.push(c);
      return `\u0000${kody.length - 1}\u0000`;
    });
    h = h
      .replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => `<img class="emoji" alt="" onerror="this.remove()" src="https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}?size=48">`)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler">$1</span>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(ctx.user(id))}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, (_, id) => {
        const r = ctx.role(id);
        return `<span class="mention role" style="--rc:${r.color}">@${esc(r.name)}</span>`;
      })
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="mention">#${esc(ctx.channel(id))}</span>`)
      .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, t) => `<span class="ts">${fmt(Number(t) * 1000)}</span>`)
      .replace(/(^|[^"'=])(https?:\/\/[^\s<]+)/g, '$1<a href="$2">$2</a>');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kody[i]}</code>`);
  };
  return (src) => {
    const out = [];
    String(src)
      .split(/```(?:\w*\n)?([\s\S]*?)```/g)
      .forEach((p, idx) => {
        if (idx % 2) return out.push(`<pre>${esc(p.replace(/\n$/, ''))}</pre>`);
        let cytat = [];
        const zrzuc = () => {
          if (cytat.length) out.push(`<blockquote>${cytat.join('<br>')}</blockquote>`);
          cytat = [];
        };
        for (const linia of p.split('\n')) {
          if (/^>\s?/.test(linia)) {
            const l = linia.replace(/^>\s?/, '');
            cytat.push(/^-#\s/.test(l) ? `<span class="sub">${inline(l.slice(3))}</span>` : /^-\s/.test(l) ? `• ${inline(l.slice(2))}` : inline(l));
            continue;
          }
          zrzuc();
          if (!linia.trim()) continue;
          if (/^-#\s/.test(linia)) out.push(`<div class="sub">${inline(linia.slice(3))}</div>`);
          else if (/^#{1,3}\s/.test(linia)) out.push(`<div class="h">${inline(linia.replace(/^#+\s/, ''))}</div>`);
          else out.push(`<div>${inline(linia)}</div>`);
        }
        zrzuc();
      });
    return out.join('');
  };
}

function rysuj(items, md) {
  return items
    .map((it) => {
      if (it.k === 'text') return `<div class="td">${md(it.content)}</div>`;
      if (it.k === 'sep') return '<hr>';
      if (it.k === 'img') return it.url && !it.url.startsWith('attachment://') ? `<img class="media" src="${esc(it.url)}" alt="">` : '';
      if (it.k === 'select') return `<div class="select"><span>${esc(it.label)}</span><span>⌄</span></div>`;
      if (it.k === 'button')
        return `<span class="btn s${it.style}">${it.emoji ? `<img class="emoji" onerror="this.remove()" src="https://cdn.discordapp.com/emojis/${it.emoji}.png?size=32" alt="">` : ''}${esc(it.label)}</span>`;
      if (it.k === 'section') return `<div class="section"><div>${rysuj(it.items, md)}</div>${it.thumb ? `<img class="thumb" src="${esc(it.thumb)}" alt="">` : ''}</div>`;
      if (it.k === 'container') return `<div class="container" style="--ac:${it.color != null ? hex(it.color) : 'var(--line)'}">${rysuj(it.items, md)}</div>`;
      return '';
    })
    .join('');
}

/**
 * @param {object} p
 * @param {import('discord.js').TextChannel} p.kanal
 * @param {import('discord.js').Message[]} p.wiadomosci
 * @param {object} p.ticket dokument Ticket
 * @param {string} p.typLabel
 * @param {string} p.zamknal nazwa osoby
 * @param {string} p.powod
 */
function html({ kanal, wiadomosci, ticket, typLabel, zamknal, powod }) {
  const guild = kanal.guild;
  const ctx = {
    user: (id) => guild?.members.cache.get(id)?.displayName || kanal.client.users.cache.get(id)?.username || id,
    role: (id) => {
      const r = guild?.roles.cache.get(id);
      return { name: r?.name || 'rola', color: r?.color ? hex(r.color) : hex(M.kolor) };
    },
    channel: (id) => guild?.channels.cache.get(id)?.name || id,
  };
  const md = markdown(ctx);
  const ludzie = new Set();
  let poprzednia = null;

  const wiersze = wiadomosci.map((m) => {
    const a = m.author;
    ludzie.add(a.id);
    const grupa = poprzednia && poprzednia.author.id === a.id && m.createdTimestamp - poprzednia.createdTimestamp < 5 * 60000;
    poprzednia = m;
    const nazwa = m.member?.displayName || a.globalName || a.username;
    const kolor = m.member?.displayHexColor && m.member.displayHexColor !== '#000000' ? m.member.displayHexColor : a.bot ? hex(M.kolor) : '#f2f3f5';
    let tresc = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    for (const em of m.embeds || []) {
      tresc += `<div class="container" style="--ac:${em.hexColor || 'var(--line)'}">${em.title ? `<div class="h">${esc(em.title)}</div>` : ''}${em.description ? `<div class="td">${md(em.description)}</div>` : ''}${(em.fields || []).map((f) => `<div class="td"><b>${esc(f.name)}</b>${md(f.value)}</div>`).join('')}</div>`;
    }
    tresc += rysuj(splaszcz((m.components || []).map((c) => (c.toJSON ? c.toJSON() : c))), md);
    for (const att of m.attachments?.values?.() || []) {
      const obraz = att.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
      tresc += obraz
        ? `<a href="${esc(att.url)}"><img class="media" src="${esc(att.url)}" alt="${esc(att.name || '')}"></a>`
        : `<a class="file" href="${esc(att.url)}">📄 ${esc(att.name || att.url.split('/').pop())}</a>`;
    }
    const av = a.displayAvatarURL ? a.displayAvatarURL({ size: 64 }) : '';
    return grupa
      ? `<div class="msg g"><span class="gt">${m.createdAt.toLocaleTimeString('pl-PL', { timeZone: M.strefa, hour: '2-digit', minute: '2-digit' })}</span><div class="body">${tresc}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(av)}" alt=""><div class="body"><div class="meta"><span class="name" style="color:${kolor}">${esc(nazwa)}</span>${a.bot ? '<span class="tag">APL.</span>' : ''}<span class="time">${fmt(m.createdAt)}</span></div>${tresc}</div></div>`;
  });

  const stat = (k, v) => `<div class="stat"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  const nr = String(ticket?.num || 0).padStart(4, '0');
  const akcent = hex(M.kolor);
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transkrypt #${nr} ˈ ${esc(M.nazwa)}</title>
<style>
:root{--bg:#313338;--panel:#2b2d31;--deep:#1e1f22;--line:#3f4147;--text:#dbdee1;--dim:#949ba4;--white:#f2f3f5;--accent:${akcent}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#00a8fc;text-decoration:none}a:hover{text-decoration:underline}
header{background:linear-gradient(120deg,#1b1340,#0d0921 70%);border-bottom:3px solid var(--accent);padding:28px 20px}
.hw{max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between}
.brand{font:800 13px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:#b9a6ff}
h1{margin:8px 0 4px;color:#fff;font-size:28px}h1 small{color:var(--dim);font-size:16px;font-weight:500}
.stats{display:flex;flex-wrap:wrap;gap:10px}.stat{background:rgba(0,0,0,.3);border:1px solid rgba(139,108,255,.4);border-radius:10px;padding:8px 12px;min-width:110px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:16px 20px 40px}
.msg{display:flex;gap:16px;padding:6px 8px;border-radius:6px;margin-top:12px}.msg:hover{background:#2e3035}
.msg.g{margin-top:0;padding-top:1px;padding-bottom:1px}.gt{width:40px;flex:none;font-size:11px;color:transparent;text-align:right;padding-top:4px}.msg.g:hover .gt{color:var(--dim)}
.av{width:40px;height:40px;border-radius:50%;flex:none;background:var(--deep)}
.body{min-width:0;flex:1}.meta{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.name{font-weight:600}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px}
.content,.td{overflow-wrap:anywhere}.td+.td{margin-top:6px}
.container{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--ac);border-radius:8px;padding:12px 14px;margin-top:6px;max-width:560px}
.section{display:flex;gap:12px;justify-content:space-between}.thumb{width:64px;height:64px;border-radius:8px;flex:none}
hr{border:0;border-top:1px solid var(--line);margin:10px 0}
pre{background:#383a40;border:1px solid #45474e;border-radius:6px;padding:10px 12px;margin:4px 0;font:600 14px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#fff;white-space:pre-wrap}
code{background:#383a40;border:1px solid #45474e;border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:2px 0;border-left:4px solid #4e5058;padding-left:12px;line-height:1.55}
b{color:var(--white)}.sub{font-size:12px;color:var(--dim)}.h{font-weight:700;color:#fff;font-size:16px}
.emoji{width:20px;height:20px;vertical-align:-4px;margin:0 1px}
.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}
.mention.role{background:color-mix(in srgb,var(--rc) 20%,transparent);color:var(--rc)}
.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 3px}.spoiler{background:#1e1f22;color:#1e1f22;border-radius:3px}.spoiler:hover{color:inherit}
.select{background:var(--deep);border:1px solid #45474e;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:var(--dim);margin-top:4px}
.btn{display:inline-flex;align-items:center;gap:4px;margin:4px 6px 0 0;padding:5px 12px;border-radius:6px;color:#fff;font-size:13px;background:#4e5058}.btn.s1{background:#5865f2}.btn.s3{background:#248046}.btn.s4{background:#da373c}
.media{display:block;max-width:100%;border-radius:8px;margin-top:6px;max-height:340px}
.file{display:inline-flex;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body>
<header><div class="hw"><div>
<div class="brand">${esc(M.emoji)} ˈ ${esc(M.nazwa.toUpperCase())} × TRANSKRYPT</div>
<h1>Ticket #${nr} <small>#${esc(kanal.name)}</small></h1>
</div><div class="stats">
${stat('Kategoria', typLabel || ticket?.typ || '-')}
${stat('Klient', ticket ? ctx.user(ticket.ownerId) : '-')}
${stat('Przejął', ticket?.przejal ? ctx.user(ticket.przejal) : 'Nikt')}
${stat('Zamknął', zamknal || '-')}
${stat('Wiadomości', wiadomosci.length)}
${stat('Uczestnicy', ludzie.size)}
</div></div></header>
<main>${wiersze.join('\n')}</main>
<footer>© ${new Date().getFullYear()} ${esc(M.stylizowana)} ˈ Otwarty ${ticket?.createdAt ? fmt(ticket.createdAt) : '-'} ˈ Zamknięty ${fmt(Date.now())} ˈ Powód: ${esc(powod || 'Brak')}</footer>
</body></html>`;
}

/** Gotowy załącznik HTML. */
async function transkrypt(kanal, ticket, meta = {}) {
  const wiadomosci = await zbierzWiadomosci(kanal);
  const plik = html({ kanal, wiadomosci, ticket, ...meta });
  const nr = String(ticket?.num || 0).padStart(4, '0');
  return { plik: new AttachmentBuilder(Buffer.from(plik, 'utf8'), { name: `transkrypt-${nr}.html` }), ile: wiadomosci.length };
}

module.exports = { transkrypt, html, zbierzWiadomosci };
