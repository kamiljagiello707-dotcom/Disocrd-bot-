// Transkrypt kanału jako strona HTML w stylu Discorda (zimowy motyw)
const { AttachmentBuilder } = require('discord.js');
const { fetchAllMessages } = require('./discord');
const { fmtDate } = require('./time');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hex = (n) => `#${Number(n || 0).toString(16).padStart(6, '0')}`;

function makeMd(ctx) {
  const inline = (s) => {
    let h = esc(s);
    const codes = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => {
      codes.push(c);
      return `\u0000${codes.length - 1}\u0000`;
    });
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(ctx.user(id))}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(ctx.role(id))}</span>`)
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="mention">#${esc(ctx.channel(id))}</span>`)
      .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, t) => `<span class="ts">${fmtDate(new Date(t * 1000))}</span>`)
      .replace(/&lt;a?:(\w+):(\d+)&gt;/g, (_, n, id) => `<img class="emo" src="https://cdn.discordapp.com/emojis/${id}.webp?size=32" alt=":${n}:">`)
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  };
  return (src) => {
    const out = [];
    String(src)
      .split(/```(?:\w*\n)?([\s\S]*?)```/g)
      .forEach((p, idx) => {
        if (idx % 2) return out.push(`<pre>${esc(p.replace(/\n$/, ''))}</pre>`);
        let q = [];
        const flush = () => {
          if (q.length) out.push(`<blockquote>${q.join('<br>')}</blockquote>`);
          q = [];
        };
        for (const l of p.split('\n')) {
          if (/^>\s?/.test(l)) {
            q.push(inline(l.replace(/^>\s?/, '')));
            continue;
          }
          flush();
          if (!l.trim()) continue;
          if (/^-#\s/.test(l)) out.push(`<div class="sub">${inline(l.slice(3))}</div>`);
          else if (/^#{1,3}\s/.test(l)) out.push(`<div class="h">${inline(l.replace(/^#+\s/, ''))}</div>`);
          else out.push(`<div>${inline(l)}</div>`);
        }
        flush();
      });
    return out.join('');
  };
}

/**
 * @param {object} p
 * @param {import('discord.js').TextChannel} p.channel
 * @param {object} p.cfg konfiguracja serwera
 * @param {string} p.title np. "Wymiana #0012"
 * @param {Array<[string,string]>} p.info pary etykieta/wartość w nagłówku
 */
async function buildTranscript({ channel, cfg, title, info = [], note = '' }) {
  const messages = await fetchAllMessages(channel);
  const guild = channel.guild;
  const ctx = {
    user: (id) => guild?.members.cache.get(id)?.displayName || channel.client.users.cache.get(id)?.username || id,
    role: (id) => guild?.roles.cache.get(id)?.name || 'rola',
    channel: (id) => guild?.channels.cache.get(id)?.name || id,
  };
  const md = makeMd(ctx);
  const people = new Set();
  let last = null;

  const rows = messages.map((m) => {
    const a = m.author;
    people.add(a.id);
    const grouped = last && last.author.id === a.id && m.createdTimestamp - last.createdTimestamp < 5 * 60000;
    last = m;
    const name = m.member?.displayName || a.globalName || a.username;
    const color = m.member?.displayHexColor && m.member.displayHexColor !== '#000000' ? m.member.displayHexColor : '#f2f3f5';
    let body = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    for (const e of m.embeds || []) {
      body += `<div class="embed" style="--ac:${e.hexColor || '#38bdf8'}">${e.title ? `<div class="h">${esc(e.title)}</div>` : ''}${
        e.description ? `<div class="td">${md(e.description)}</div>` : ''
      }${(e.fields || []).map((f) => `<div class="td"><b>${esc(f.name)}</b><br>${md(f.value)}</div>`).join('')}${
        e.footer?.text ? `<div class="sub">${esc(e.footer.text)}</div>` : ''
      }</div>`;
    }
    for (const r of m.components || []) {
      const btns = (r.components || []).map((c) => `<span class="btn">${esc(`${c.emoji?.name || ''} ${c.label || c.placeholder || ''}`.trim())}</span>`);
      if (btns.length) body += `<div>${btns.join('')}</div>`;
    }
    for (const att of m.attachments?.values?.() || []) {
      const img = att.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
      body += img
        ? `<a href="${esc(att.url)}"><img class="media" src="${esc(att.url)}" alt=""></a>`
        : `<a class="file" href="${esc(att.url)}">📄 ${esc(att.name || 'plik')}</a>`;
    }
    const av = a.displayAvatarURL?.({ size: 64 }) || '';
    return grouped
      ? `<div class="msg g"><div class="pad"></div><div class="body">${body}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(av)}" alt=""><div class="body"><div class="meta"><span class="name" style="color:${color}">${esc(name)}</span>${
          a.bot ? '<span class="tag">APL.</span>' : ''
        }<span class="time">${fmtDate(m.createdAt)}</span></div>${body}</div></div>`;
  });

  const brand = `${cfg?.branding?.emoji || '❄️'} ${cfg?.branding?.name || 'EXCHANGE'}`;
  const accent = hex(cfg?.branding?.color ?? 0x38bdf8);
  const stats = [...info, ['Wiadomości', String(messages.length)], ['Uczestnicy', String(people.size)]]
    .map(([k, v]) => `<div class="stat"><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
    .join('');

  const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} – ${esc(brand)}</title><style>
:root{--bg:#0f1724;--panel:#162132;--line:#24344d;--text:#dbe7f5;--dim:#8aa0bb;--ac:${accent}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#7dd3fc}header{background:linear-gradient(135deg,#0b3a5c,#0f1724 70%);border-bottom:3px solid var(--ac);padding:26px 20px}
.w{max-width:980px;margin:0 auto}.brand{font:800 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.2em;color:#bae6fd}
h1{margin:8px 0 14px;color:#fff;font-size:26px}.stats{display:flex;flex-wrap:wrap;gap:10px}
.stat{background:rgba(255,255,255,.05);border:1px solid rgba(125,211,252,.3);border-radius:10px;padding:8px 12px;min-width:120px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:12px 20px 40px}.msg{display:flex;gap:14px;padding:6px 8px;border-radius:8px;margin-top:10px}
.msg:hover{background:rgba(255,255,255,.03)}.msg.g{margin-top:0}.pad{width:40px;flex:none}
.av{width:40px;height:40px;border-radius:50%;flex:none;background:#000}.body{min-width:0;flex:1}
.meta{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.name{font-weight:700}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px}
.embed{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--ac);border-radius:8px;padding:12px 14px;margin-top:6px;max-width:560px}
.td+.td{margin-top:6px}.h{font-weight:800;color:#fff;margin-bottom:4px}.sub{font-size:12px;color:var(--dim);margin-top:6px}
blockquote{margin:2px 0;border-left:3px solid #3b5675;padding-left:10px}code{background:#0b1220;border:1px solid var(--line);border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,monospace}
pre{background:#0b1220;border:1px solid var(--line);border-radius:6px;padding:10px;white-space:pre-wrap}.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}
.ts{background:rgba(255,255,255,.07);border-radius:3px;padding:0 3px}.emo{width:20px;height:20px;vertical-align:-4px}
.btn{display:inline-block;margin:4px 6px 0 0;padding:4px 10px;border-radius:4px;background:#24344d;color:#fff;font-size:13px}
.media{max-width:100%;max-height:340px;border-radius:8px;margin-top:6px}.file{display:inline-block;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body><header><div class="w"><div class="brand">${esc(brand)} × TRANSKRYPT</div><h1>${esc(title)}</h1><div class="stats">${stats}</div></div></header>
<main>${rows.join('\n')}</main><footer>#${esc(channel.name)} ︲ wygenerowano ${esc(fmtDate(new Date()))}${note ? ` ︲ ${esc(note)}` : ''}</footer></body></html>`;

  const name = `transkrypt-${channel.name.replace(/[^\w-]+/g, '').slice(0, 40) || channel.id}.html`;
  return { buffer: Buffer.from(html, 'utf8'), name, attachment: () => new AttachmentBuilder(Buffer.from(html, 'utf8'), { name }) };
}

module.exports = { buildTranscript };
