// 🎮 TanieGierki︲transkrypt HTML ticketu - wygląda jak Discord (awatary, kolory ról, wzmianki, załączniki), ciemny motyw w kolorze marki
const config = require('./config.js');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtDate = (d) =>
  d.toLocaleString('pl-PL', { timeZone: config.timezone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const hex = (n) => `#${Number(n || 0).toString(16).padStart(6, '0')}`;

// komponenty V2 → płaska lista do wyrenderowania
function flattenComps(comps, out = []) {
  for (const c of comps || []) {
    if (c.type === 10 && c.content) out.push({ kind: 'text', content: c.content });
    else if (c.type === 14) out.push({ kind: 'sep' });
    else if (c.type === 12) for (const it of c.items || []) out.push({ kind: 'img', url: it.media?.url });
    else if (c.type === 13) out.push({ kind: 'file', url: c.file?.url });
    else if (c.type === 3 || c.type === 5) out.push({ kind: 'select', label: c.placeholder || 'Menu' });
    else if (c.type === 2) out.push({ kind: 'button', label: c.label || '', emoji: c.emoji });
    if (c.type === 17) out.push({ kind: 'container', color: c.accent_color, items: flattenComps(c.components) });
    else if (c.type === 9) {
      out.push({ kind: 'section', items: flattenComps(c.components), thumb: c.accessory?.media?.url });
    } else if (c.components) flattenComps(c.components, out);
  }
  return out;
}

// prosty markdown Discorda → HTML
function makeMd(nazwy, role, kanaly) {
  const emojiImg = (id, n, a) => `<img class="emoji" src="https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}" alt=":${esc(n)}:">`;
  const inline = (s) => {
    let h = esc(s);
    const kody = [];
    const emotki = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => (kody.push(c), `\u0000${kody.length - 1}\u0000`));
    h = h.replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => (emotki.push(emojiImg(id, n, a)), `\u0001${emotki.length - 1}\u0001`));
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(nazwy.get(id) || 'użytkownik')}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, (_, id) => {
        const r = role.get(id);
        return `<span class="mention" style="${r?.color ? `color:${hex(r.color)};background:${hex(r.color)}22` : ''}">@${esc(r?.name || 'rola')}</span>`;
      })
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="mention">#${esc(kanaly.get(id) || 'kanał')}</span>`)
      .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, t) => `<span class="ts">${fmtDate(new Date(t * 1000))}</span>`)
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kody[i]}</code>`).replace(/\u0001(\d+)\u0001/g, (_, i) => emotki[i]);
  };
  const linia = (l) => {
    if (/^-#\s/.test(l)) return `<div class="sub">${inline(l.slice(3))}</div>`;
    if (/^#{1,3}\s/.test(l)) return `<div class="h">${inline(l.replace(/^#+\s/, ''))}</div>`;
    if (/^[-*]\s/.test(l)) return `<div>• ${inline(l.slice(2))}</div>`;
    return `<div>${inline(l)}</div>`;
  };
  return (src) => {
    const out = [];
    String(src)
      .split(/```(?:\w*\n)?([\s\S]*?)```/g)
      .forEach((p, i) => {
        if (i % 2) return out.push(`<pre>${esc(p.replace(/\n$/, ''))}</pre>`);
        let cytat = [];
        const zamknij = () => {
          if (cytat.length) out.push(`<blockquote>${cytat.join('')}</blockquote>`);
          cytat = [];
        };
        for (const l of p.split('\n')) {
          if (/^>\s?/.test(l)) {
            cytat.push(linia(l.replace(/^>\s?/, '')));
            continue;
          }
          zamknij();
          if (l.trim()) out.push(linia(l));
        }
        zamknij();
      });
    return out.join('');
  };
}

function renderItems(items, md) {
  return items
    .map((it) => {
      if (it.kind === 'text') return `<div class="td">${md(it.content)}</div>`;
      if (it.kind === 'sep') return '<hr>';
      if (it.kind === 'img') return it.url && !it.url.startsWith('attachment://') ? `<img class="media" src="${esc(it.url)}" alt="">` : '<div class="sub">[baner]</div>';
      if (it.kind === 'file') return `<span class="file">📄 ${esc((it.url || 'plik').split('/').pop().split('?')[0])}</span>`;
      if (it.kind === 'select') return `<div class="select"><span>${md(it.label)}</span><span>⌄</span></div>`;
      if (it.kind === 'button') {
        const em = it.emoji?.id ? `<img class="emoji" src="https://cdn.discordapp.com/emojis/${it.emoji.id}.${it.emoji.animated ? 'gif' : 'png'}" alt="">` : esc(it.emoji?.name || '');
        return `<span class="btn">${em} ${esc(it.label)}</span>`;
      }
      if (it.kind === 'section') return `<div class="section"><div>${renderItems(it.items, md)}</div>${it.thumb && !it.thumb.startsWith('attachment://') ? `<img class="thumb" src="${esc(it.thumb)}" alt="">` : ''}</div>`;
      if (it.kind === 'container') return `<div class="container" style="border-left-color:${hex(it.color ?? config.color)}">${renderItems(it.items, md)}</div>`;
      return '';
    })
    .join('');
}

// guild - serwer (role, kanały), channel - kanał ticketu, messages - od najstarszej, t - dane ticketu
function renderTranscript({ guild, channel, messages, t, categoryLabel }) {
  const nazwy = new Map([[t.userId, t.userTag]]);
  for (const m of guild?.members?.cache?.values?.() || []) nazwy.set(m.id, m.displayName || m.user?.username);
  const kolory = new Map();
  for (const m of messages) {
    nazwy.set(m.author.id, m.member?.displayName || m.author.globalName || m.author.username);
    if (m.member?.displayHexColor && m.member.displayHexColor !== '#000000') kolory.set(m.author.id, m.member.displayHexColor);
    for (const u of m.mentions?.users?.values?.() || []) nazwy.set(u.id, u.globalName || u.username);
  }
  const role = new Map([...(guild?.roles?.cache?.values?.() || [])].map((r) => [r.id, { name: r.name, color: r.color }]));
  const kanaly = new Map([...(guild?.channels?.cache?.values?.() || [])].map((c) => [c.id, c.name]));
  const md = makeMd(nazwy, role, kanaly);
  const kolor = hex(config.color);
  let poprzednia = null;
  const wiersze = messages.map((m) => {
    const a = m.author;
    const grupa = poprzednia && poprzednia.author.id === a.id && m.createdTimestamp - poprzednia.createdTimestamp < 5 * 60000;
    poprzednia = m;
    let tresc = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    tresc += renderItems(flattenComps((m.components || []).map((c) => (c.toJSON ? c.toJSON() : c))), md);
    for (const zal of m.attachments?.values?.() || []) {
      const obraz = zal.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(zal.url);
      tresc += obraz ? `<a href="${esc(zal.url)}"><img class="media" src="${esc(zal.url)}" alt=""></a>` : `<a class="file" href="${esc(zal.url)}">📄 ${esc(zal.name || 'plik')}</a>`;
    }
    const imie = nazwy.get(a.id) || a.username;
    const styl = kolory.get(a.id) ? ` style="color:${kolory.get(a.id)}"` : '';
    return grupa
      ? `<div class="msg g"><span class="gt"></span><div class="body">${tresc}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(a.displayAvatarURL?.({ size: 64 }) || '')}" alt=""><div class="body"><div class="meta"><span class="name"${styl}>${esc(imie)}</span>${a.bot ? '<span class="tag">APL.</span>' : ''}<span class="time">${fmtDate(m.createdAt || new Date(m.createdTimestamp))}</span></div>${tresc}</div></div>`;
  });
  const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${esc(v)}</b></div>`;
  const ikona = guild?.iconURL?.({ size: 128 }) || '';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transkrypt ${esc(t.code)} × ${esc(config.name)}</title><style>
:root{--bg:#313338;--panel:#2b2d31;--deep:#1e1f22;--line:#3f4147;--text:#dbdee1;--dim:#949ba4;--brand:${kolor}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#00a8fc;text-decoration:none}header{background:linear-gradient(120deg,#144b7e,#0a1b48 55%,#111d2e);border-bottom:3px solid var(--brand);padding:26px 20px}
.hw{max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between}.id{display:flex;gap:14px;align-items:center}
.logo{width:64px;height:64px;border-radius:16px;background:var(--deep)}.brand{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:var(--brand)}
h1{margin:6px 0 0;color:#fff;font-size:26px}h1 small{color:var(--dim);font-size:15px;font-weight:500}
.stats{display:flex;flex-wrap:wrap;gap:10px}.stat{background:rgba(0,0,0,.3);border:1px solid color-mix(in srgb,var(--brand) 45%,transparent);border-radius:10px;padding:8px 12px;min-width:110px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:16px 20px 40px}.msg{display:flex;gap:16px;padding:6px 8px;border-radius:6px;margin-top:12px}.msg:hover{background:#2e3035}.msg.g{margin-top:0}
.gt{width:40px;flex:none}.av{width:40px;height:40px;border-radius:50%;flex:none;background:var(--deep)}.body{min-width:0;flex:1}
.meta{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.name{font-weight:600;color:#f2f3f5}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px}.content,.td{overflow-wrap:anywhere}
.container{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--brand);border-radius:8px;padding:12px 14px;margin-top:6px;max-width:600px}
.section{display:flex;gap:12px;justify-content:space-between}.thumb{width:72px;height:72px;border-radius:8px;object-fit:cover}
hr{border:0;border-top:1px solid var(--line);margin:10px 0}pre{background:#1e1f22;border:1px solid #232428;border-radius:6px;padding:9px 12px;margin:4px 0;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}
code{background:#1e1f22;border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:2px 0;border-left:4px solid #4e5058;padding-left:12px;line-height:1.6}b{color:#f2f3f5}.sub{font-size:12px;color:var(--dim)}.h{font-weight:700;color:#fff;font-size:17px;margin:2px 0}
.emoji{width:20px;height:20px;vertical-align:-4px;object-fit:contain}.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 3px}
.select{background:var(--deep);border:1px solid #45474e;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:var(--dim);margin-top:6px}
.btn{display:inline-flex;align-items:center;gap:4px;margin:6px 6px 0 0;padding:6px 14px;border-radius:8px;color:#fff;font-size:14px;background:#4e5058}
.media{display:block;max-width:100%;border-radius:8px;margin-top:6px;max-height:340px}.file{display:inline-flex;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body><header><div class="hw"><div class="id">${ikona ? `<img class="logo" src="${esc(ikona)}" alt="">` : ''}<div>
<div class="brand">${esc(config.name.toUpperCase())}™ × TRANSKRYPT</div><h1>Ticket ${esc(t.code)} <small>#${esc(channel?.name || '')}</small></h1></div></div>
<div class="stats">${stat('Kategoria', categoryLabel || t.type)}${stat('Klient', t.userTag)}${stat('Obsługa', t.claimedBy ? nazwy.get(t.claimedBy) || t.claimedBy : 'Nikt')}${stat('Zrealizowane', t.realizedAt ? `${(Number(t.priceGr || 0) / 100).toFixed(2)} ${config.currency}` : 'Nie')}${stat('Wiadomości', String(messages.length))}</div></div></header>
<main>${wiersze.join('\n')}</main><footer>© ${config.year || new Date().getFullYear()} ${esc(config.name)}™ × Otwarty ${fmtDate(new Date(t.createdAt || Date.now()))} × Zamknięty ${fmtDate(new Date(t.closedAt || Date.now()))} × Powód: ${esc(t.closeReason || 'Brak')}</footer></body></html>`;
}

// wszystkie wiadomości z kanału (od najstarszej), max 2000
async function fetchAllMessages(channel, max = 2000) {
  const wszystkie = [];
  let before;
  while (wszystkie.length < max) {
    const paczka = await channel.messages.fetch({ limit: 100, before, cache: false });
    if (!paczka.size) break;
    wszystkie.push(...paczka.values());
    before = paczka.last().id;
    if (paczka.size < 100) break;
  }
  return wszystkie.reverse();
}

module.exports = { renderTranscript, fetchAllMessages, flattenComps, esc };
