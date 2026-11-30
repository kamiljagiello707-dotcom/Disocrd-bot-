// 🌙 Notharis Studio ︲ transkrypt HTML ticketu
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ───────────── transkrypt HTML ─────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtDate = (d) => d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function flattenComps(comps, out = []) {
  for (const c of comps || []) {
    if (c.type === 10 && c.content) out.push({ kind: 'text', content: c.content });
    else if (c.type === 14) out.push({ kind: 'sep' });
    else if (c.type === 12) for (const it of c.items || []) out.push({ kind: 'img', url: it.media?.url });
    else if (c.type === 13) out.push({ kind: 'file', url: c.file?.url });
    else if (c.type === 3 || c.type === 5) out.push({ kind: 'select', label: c.placeholder || 'Menu' });
    else if (c.type === 2) out.push({ kind: 'button', label: c.label || '', emoji: c.emoji });
    if (c.type === 17) out.push({ kind: 'container', items: flattenComps(c.components) });
    else if (c.components) flattenComps(c.components, out);
  }
  return out;
}
function makeMd(names) {
  const emojiImg = (id, name, a) => `<img class="emoji" src="https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}" alt=":${esc(name)}:">`;
  const inline = (s) => {
    let h = esc(s);
    const codes = [];
    const emojis = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
    h = h.replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => (emojis.push(emojiImg(id, n, a)), `\u0001${emojis.length - 1}\u0001`));
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(names.get(id) || id)}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, () => '<span class="mention">@rola</span>')
      .replace(/&lt;#(\d+)&gt;/g, () => '<span class="mention">#kanał</span>')
      .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, ts) => `<span class="ts">${fmtDate(new Date(ts * 1000))}</span>`)
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`).replace(/\u0001(\d+)\u0001/g, (_, i) => emojis[i]);
  };
  const line = (l) => {
    if (l.startsWith('\u0003')) return `<pre class="hb">${esc(l.slice(1))}</pre>`;
    if (/^-#\s/.test(l)) return `<div class="sub">${inline(l.slice(3))}</div>`;
    if (/^#{1,3}\s/.test(l)) return `<div class="h">${inline(l.replace(/^#+\s/, ''))}</div>`;
    if (/^[-*]\s/.test(l)) return `<div>• ${inline(l.slice(2))}</div>`;
    return `<div>${inline(l)}</div>`;
  };
  return (src) => {
    const out = [];
    String(src)
      .replace(/^#{1,3}\s*```([^`\n]*)```\s*$/gm, (_, t) => '\u0003' + t)
      .split(/```(?:\w*\n)?([\s\S]*?)```/g)
      .forEach((p, idx) => {
        if (idx % 2) return out.push(`<pre>${esc(p.replace(/\n$/, ''))}</pre>`);
        let quote = [];
        const flushQ = () => {
          if (quote.length) out.push(`<blockquote>${quote.join('')}</blockquote>`);
          quote = [];
        };
        for (const l of p.split('\n')) {
          if (/^>\s?/.test(l)) {
            quote.push(line(l.replace(/^>\s?/, '')));
            continue;
          }
          flushQ();
          if (l.trim()) out.push(line(l));
        }
        flushQ();
      });
    return out.join('');
  };
}
function renderItems(items, md) {
  return items
    .map((it) => {
      if (it.kind === 'text') return `<div class="td">${md(it.content)}</div>`;
      if (it.kind === 'sep') return '<hr>';
      if (it.kind === 'img') return it.url ? `<img class="media" src="${esc(it.url)}" alt="">` : '';
      if (it.kind === 'file') return `<span class="file">📄 ${esc((it.url || 'plik').split('/').pop().split('?')[0])}</span>`;
      if (it.kind === 'select') return `<div class="select"><span>${md(it.label)}</span><span>⌄</span></div>`;
      if (it.kind === 'button') {
        const em = it.emoji?.id ? `<img class="emoji" src="https://cdn.discordapp.com/emojis/${it.emoji.id}.${it.emoji.animated ? 'gif' : 'png'}" alt="">` : esc(it.emoji?.name || '');
        return `<span class="btn">${em}${esc(it.label)}</span>`;
      }
      if (it.kind === 'container') return `<div class="container">${renderItems(it.items, md)}</div>`;
      return '';
    })
    .join('');
}
function renderTranscript({ guild, channel, messages, t }) {
  const names = new Map([[t.ownerId, t.ownerTag]]);
  for (const m of messages) {
    names.set(m.author.id, m.author.globalName || m.author.username);
    for (const u of m.mentions?.users?.values?.() || []) names.set(u.id, u.globalName || u.username);
  }
  const md = makeMd(names);
  const cat = TK().categories[t.cat];
  let last = null;
  const rows = messages.map((m) => {
    const a = m.author;
    const grouped = last && last.author.id === a.id && m.createdTimestamp - last.createdTimestamp < 5 * 60000;
    last = m;
    let body = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    body += renderItems(flattenComps((m.components || []).map((c) => (c.toJSON ? c.toJSON() : c))), md);
    for (const att of m.attachments?.values?.() || []) {
      const isImg = att.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
      body += isImg ? `<a href="${esc(att.url)}"><img class="media" src="${esc(att.url)}" alt=""></a>` : `<a class="file" href="${esc(att.url)}">📄 ${esc(att.name || 'plik')}</a>`;
    }
    const name = a.globalName || a.username;
    return grouped
      ? `<div class="msg g"><span class="gt"></span><div class="body">${body}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(a.displayAvatarURL({ size: 64 }))}" alt=""><div class="body"><div class="meta"><span class="name">${esc(name)}</span>${a.bot ? '<span class="tag">APL.</span>' : ''}<span class="time">${fmtDate(m.createdAt)}</span></div>${body}</div></div>`;
  });
  const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${esc(v)}</b></div>`;
  const icon = guild?.iconURL({ size: 128 }) || client.user?.displayAvatarURL({ size: 128 }) || '';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transkrypt ${esc(t.id)} × ${esc(SHOP)}</title><style>
:root{--bg:#313338;--panel:#2b2d31;--deep:#1e1f22;--line:#3f4147;--text:#dbdee1;--dim:#949ba4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#00a8fc;text-decoration:none}header{background:linear-gradient(120deg,#0f2a4a,#040b16 70%);border-bottom:3px solid #9cc8ff;padding:26px 20px}
.hw{max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between}.id{display:flex;gap:14px;align-items:center}
.logo{width:64px;height:64px;border-radius:16px;background:var(--deep)}.brand{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:#9cc8ff}
h1{margin:6px 0 0;color:#fff;font-size:26px}h1 small{color:var(--dim);font-size:15px;font-weight:500}
.stats{display:flex;flex-wrap:wrap;gap:10px}.stat{background:rgba(0,0,0,.3);border:1px solid rgba(156,200,255,.35);border-radius:10px;padding:8px 12px;min-width:110px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:16px 20px 40px}.msg{display:flex;gap:16px;padding:6px 8px;border-radius:6px;margin-top:12px}.msg.g{margin-top:0}
.gt{width:40px;flex:none}.av{width:40px;height:40px;border-radius:50%;flex:none;background:var(--deep)}.body{min-width:0;flex:1}
.meta{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.name{font-weight:600;color:#f2f3f5}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px}.content,.td{overflow-wrap:anywhere}
.container{background:var(--panel);border:1px solid var(--line);border-left:4px solid #000;border-radius:8px;padding:12px 14px;margin-top:6px;max-width:560px}
hr{border:0;border-top:1px solid var(--line);margin:10px 0}pre{background:#1e1f22;border:1px solid #232428;border-radius:6px;padding:9px 12px;margin:4px 0;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}
pre.hb{font-size:18px;font-weight:700;color:#fff;background:#383a40}code{background:#1e1f22;border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:2px 0;border-left:4px solid #4e5058;padding-left:12px;line-height:1.6}b{color:#f2f3f5}.sub{font-size:12px;color:var(--dim)}.h{font-weight:700;color:#fff;font-size:17px;margin:2px 0}
.emoji{width:20px;height:20px;vertical-align:-4px;object-fit:contain}.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 3px}
.select{background:var(--deep);border:1px solid #45474e;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:var(--dim)}
.btn{display:flex;width:max-content;align-items:center;gap:4px;margin:6px 0 0;padding:6px 14px;border-radius:8px;color:#fff;font-size:14px;background:#4e5058}
.media{display:block;max-width:100%;border-radius:8px;margin-top:6px;max-height:340px}.file{display:inline-flex;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body><header><div class="hw"><div class="id">${icon ? `<img class="logo" src="${esc(icon)}" alt="">` : ''}<div>
<div class="brand">${esc(SHOP.toUpperCase())} × TRANSKRYPT</div><h1>Ticket ${esc(t.id)} <small>#${esc(channel.name)}</small></h1></div></div>
<div class="stats">${stat('Kategoria', ticketLabel(t))}${stat('Klient', t.ownerTag)}${stat('Przejął', t.claimedBy ? names.get(t.claimedBy) || t.claimedBy : 'Nikt')}${stat('Zrealizowane', t.completed ? `${(t.amount || 0).toFixed(2)} PLN` : 'Nie')}${stat('Wiadomości', String(messages.length))}</div></div></header>
<main>${rows.join('\n')}</main><footer>© ${new Date().getFullYear()} ${esc(SHOP)} × Otwarty ${fmtDate(new Date(t.createdAt * 1000))} × Zamknięty ${fmtDate(new Date((t.closedAt || now()) * 1000))} × Powód: ${esc(t.closeReason || 'Brak')}</footer></body></html>`;
}
async function fetchAllMessages(channel, max = 2000) {
  const all = [];
  let before;
  while (all.length < max) {
    const batch = await channel.messages.fetch({ limit: 100, before, cache: false });
    if (!batch.size) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return all.reverse();
}

Object.assign(global, { esc, fmtDate, flattenComps, makeMd, renderItems, renderTranscript, fetchAllMessages });
