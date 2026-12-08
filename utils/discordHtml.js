// Renderer wiadomości Components V2 do HTML w stylu Discorda.
// Używany przez transkrypty ticketów i podgląd (preview/). Nie tworzy wiadomości bota – tylko je wyświetla.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (n) => (n == null ? '#4e5058' : '#' + Number(n).toString(16).padStart(6, '0'));
const fmtDate = (d) => new Date(d).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function relative(date) {
  const diff = (new Date(date).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('pl-PL', { numeric: 'auto' });
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  for (const [u, s] of units) if (Math.abs(diff) >= s || u === 'second') return rtf.format(Math.round(diff / s), u);
  return '';
}

/**
 * ctx: { emojiUrl(id, animated), user(id) → nazwa, role(id) → { name, color }, channel(id) → nazwa }
 */
function makeMarkdown(ctx) {
  const inline = (src) => {
    const stash = [];
    const keep = (html) => { stash.push(html); return `\u0000${stash.length - 1}\u0000`; };
    let s = String(src);
    s = s.replace(/```([^`]+?)```|`([^`\n]+)`/g, (_, a, b) => keep(`<code>${esc(a ?? b)}</code>`));
    s = s.replace(/<(a?):(\w+):(\d+)>/g, (_, an, name, id) => keep(`<img class="emoji" alt=":${esc(name)}:" src="${esc(ctx.emojiUrl(id, Boolean(an), name))}">`));
    s = s.replace(/<@!?(\d+)>/g, (_, id) => keep(`<span class="mention">@${esc(ctx.user(id))}</span>`));
    s = s.replace(/<@&(\d+)>/g, (_, id) => { const r = ctx.role(id); return keep(`<span class="mention role" style="--rc:${hex(r.color)}">@${esc(r.name)}</span>`); });
    s = s.replace(/<#(\d+)>/g, (_, id) => keep(`<span class="mention">#${esc(ctx.channel(id))}</span>`));
    s = s.replace(/<t:(\d+)(?::([a-zA-Z]))?>/g, (_, t, st) => keep(`<span class="ts">${esc(st === 'R' ? relative(t * 1000) : fmtDate(t * 1000))}</span>`));
    s = s.replace(/\\([*_`~|>#\-\\[\]()])/g, (_, c) => keep(esc(c)));
    s = esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[i]);
  };

  return (src) => {
    const out = [];
    const blocks = String(src).split(/^```(?:\w*)\n([\s\S]*?)```$/gm);
    blocks.forEach((part, idx) => {
      if (idx % 2) { out.push(`<pre>${esc(part)}</pre>`); return; }
      let quote = [];
      const flush = () => { if (quote.length) out.push(`<blockquote>${quote.join('')}</blockquote>`); quote = []; };
      const lineHtml = (line) => {
        if (/^#\s/.test(line)) return `<div class="h1">${inline(line.slice(2))}</div>`;
        if (/^##\s/.test(line)) return `<div class="h2">${inline(line.slice(3))}</div>`;
        if (/^###\s/.test(line)) return `<div class="h3">${inline(line.slice(4))}</div>`;
        if (/^-#\s/.test(line)) return `<div class="sub">${inline(line.slice(3))}</div>`;
        return line.trim() ? `<div>${inline(line)}</div>` : '<div class="gap"></div>';
      };
      for (const line of part.split('\n')) {
        if (/^>\s?/.test(line)) { quote.push(lineHtml(line.replace(/^>\s?/, ''))); continue; }
        flush();
        if (line.trim()) out.push(lineHtml(line));
      }
      flush();
    });
    return out.join('');
  };
}

function emojiHtml(emoji, ctx) {
  if (!emoji) return '';
  if (emoji.id) return `<img class="emoji" alt="" src="${esc(ctx.emojiUrl(emoji.id, emoji.animated, emoji.name))}">`;
  return `<span class="uemoji">${esc(emoji.name)}</span>`;
}

const BUTTON_CLASS = { 1: 'primary', 2: 'secondary', 3: 'success', 4: 'danger', 5: 'link' };

function renderComponent(c, ctx, md) {
  switch (c.type) {
    case 10: return `<div class="text">${md(c.content)}</div>`;
    case 14: return `<div class="sep${c.divider === false ? ' nodiv' : ''}${c.spacing === 2 ? ' large' : ''}"></div>`;
    case 12: return `<div class="gallery">${c.items.map((it) => `<img src="${esc(ctx.mediaUrl(it.media.url))}" alt="">`).join('')}</div>`;
    case 13: { const f = ctx.file(c.file.url); return `<div class="file"><div class="ficon">📄</div><div><a>${esc(f.name)}</a><div class="fsize">${esc(f.size)}</div></div></div>`; }
    case 9: {
      const acc = c.accessory;
      const right = acc.type === 11
        ? `<img class="thumb" src="${esc(ctx.mediaUrl(acc.media.url))}" alt="">`
        : renderComponent(acc, ctx, md);
      return `<div class="section"><div class="stext">${c.components.map((t) => renderComponent(t, ctx, md)).join('')}</div><div class="sacc">${right}</div></div>`;
    }
    case 1: return `<div class="row">${c.components.map((x) => renderComponent(x, ctx, md)).join('')}</div>`;
    case 2: return `<span class="btn ${BUTTON_CLASS[c.style]}${c.disabled ? ' disabled' : ''}">${emojiHtml(c.emoji, ctx)}<span>${esc(c.label ?? '')}</span>${c.style === 5 ? '<span class="ext">↗</span>' : ''}</span>`;
    case 3: case 5: case 6: case 7: case 8:
      return `<div class="select${c.disabled ? ' disabled' : ''}"><span>${esc(c.placeholder ?? 'Wybierz')}</span><span class="chev">⌄</span></div>`;
    case 17: return `<div class="container" style="--accent:${hex(c.accent_color)}">${c.components.map((x) => renderComponent(x, ctx, md)).join('')}</div>`;
    default: return '';
  }
}

// message: { author, avatar, bot, timestamp, content, components (JSON), attachments: [{name, url, size}] }
function renderMessage(m, ctx) {
  const md = makeMarkdown(ctx);
  const body = [];
  if (m.content) body.push(`<div class="text">${md(m.content)}</div>`);
  for (const c of m.components ?? []) body.push(renderComponent(c, ctx, md));
  for (const a of m.attachments ?? []) {
    body.push(/\.(png|jpe?g|gif|webp)$/i.test(a.name)
      ? `<div class="gallery"><img src="${esc(a.url)}" alt=""></div>`
      : `<div class="file"><div class="ficon">📄</div><div><a href="${esc(a.url)}">${esc(a.name)}</a><div class="fsize">${esc(a.size ?? '')}</div></div></div>`);
  }
  return `<div class="msg"><img class="avatar" src="${esc(m.avatar)}" alt=""><div class="mbody"><div class="mhead"><span class="author" style="color:${esc(m.color ?? '#f2f3f5')}">${esc(m.author)}</span>${m.bot ? '<span class="tag">APLIKACJA</span>' : ''}<span class="time">${esc(fmtDate(m.timestamp))}</span></div>${body.join('')}</div></div>`;
}

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#313338;color:#dbdee1;font:16px/1.375 "gg sans","Noto Sans","Segoe UI",Helvetica,Arial,sans-serif}
.wrap{max-width:860px;margin:0 auto;padding:16px 0}.chan{padding:12px 16px;border-bottom:1px solid #26272b;color:#f2f3f5;font-weight:600}
.msg{display:flex;gap:16px;padding:8px 16px}.msg:hover{background:#2e3035}.avatar{width:40px;height:40px;border-radius:50%;flex:none;background:#5865f2}
.mbody{min-width:0;flex:1}.mhead{display:flex;align-items:center;gap:6px;margin-bottom:2px}.author{font-weight:600}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:1px 4px;border-radius:3px}.time{color:#949ba4;font-size:12px;margin-left:2px}
.container{background:#393a41;border-radius:8px;padding:16px;margin-top:4px;max-width:600px;position:relative;overflow:hidden;border:1px solid #42434a}
.container:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--accent)}
.text{word-wrap:break-word;overflow-wrap:anywhere}.h1{font-size:24px;font-weight:700;line-height:1.3;margin:2px 0}.h2{font-size:20px;font-weight:700}.h3{font-size:16px;font-weight:700;margin:2px 0}
.h1 code{font-size:20px;padding:4px 8px;line-height:1.5}.sub{font-size:13px;color:#949ba4}.gap{height:6px}
blockquote{margin:2px 0;padding:0 8px 0 12px;border-left:4px solid #4e5058;border-radius:4px}
code{background:#2b2d31;border:1px solid #232428;border-radius:4px;padding:1px 4px;font:0.85em Consolas,"Andale Mono",monospace;white-space:pre-wrap}
pre{background:#2b2d31;border:1px solid #232428;border-radius:4px;padding:8px;white-space:pre-wrap}
.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px;font-weight:500}
.mention.role{background:color-mix(in srgb,var(--rc) 20%,transparent);color:var(--rc)}.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 2px}
a{color:#00a8fc;text-decoration:none}.emoji{width:1.375em;height:1.375em;vertical-align:-0.3em;object-fit:contain}.h1 .emoji{width:1.2em;height:1.2em}.uemoji{margin-right:4px}
.sep{height:1px;background:#4e5058;margin:8px 0}.sep.nodiv{background:none}.sep.large{margin:16px 0}
.gallery img{display:block;max-width:100%;border-radius:8px}
.section{display:flex;gap:12px;align-items:flex-start}.stext{flex:1;min-width:0}.sacc{flex:none}.thumb{width:85px;height:85px;border-radius:8px;object-fit:cover}
.row{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0}.btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:8px;font-size:14px;font-weight:500;color:#fff;white-space:nowrap}
.btn .emoji{width:18px;height:18px;vertical-align:0}.btn.secondary{background:#4e5058}.btn.primary{background:#5865f2}.btn.success{background:#248046}.btn.danger{background:#da373c}.btn.link{background:#4e5058}.btn.disabled{opacity:.5}.ext{font-size:12px}
.select{display:flex;justify-content:space-between;align-items:center;width:100%;height:42px;padding:0 12px;background:#1e1f22;border:1px solid #1e1f22;border-radius:8px;color:#949ba4;font-size:15px}.chev{font-size:18px}
.file{display:flex;gap:10px;align-items:center;background:#2b2d31;border:1px solid #232428;border-radius:8px;padding:10px;max-width:420px}.ficon{font-size:28px}.fsize{color:#949ba4;font-size:12px}
@media (max-width:520px){.msg{gap:10px;padding:8px 10px}.avatar{width:34px;height:34px}.container{padding:12px}.h1{font-size:20px}.h1 code{font-size:16px}}
`;

function renderPage({ title, channel, messages, ctx }) {
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><div class="wrap"><div class="chan"># ${esc(channel)}</div>${messages.map((m) => renderMessage(m, ctx)).join('')}</div></body></html>`;
}

module.exports = { renderPage, renderMessage, makeMarkdown, esc };
