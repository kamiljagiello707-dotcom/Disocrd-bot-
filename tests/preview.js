// Podgląd wszystkich paneli: prawdziwe wiadomości bota (z przykładowymi danymi) wyrenderowane w stylu Discorda
const fs = require('fs');
const path = require('path');
const { start } = require('./harness');

const OUT = process.env.PREVIEW_OUT || path.join(__dirname, '..', 'docs', 'podglad');

(async () => {
  const { H, R, M, repl, out } = await start();
  const { users: u, guild } = H;
  const { updateConfig } = R('database/guildConfig');
  const models = R('models');

  // ── przykładowa konfiguracja (jak po kilku dniach działania) ──
  await H.cmd(u.owner, 'setup');
  let cfg = await H.cfg();
  await guild.members.cache.get(u.staff.id).roles.add(cfg.roles.exchanger);
  await guild.members.cache.get(u.mm.id).roles.add(cfg.roles.middleman);
  const cmd = (name, o) => H.cmd(u.owner, name, o);
  await cmd('platforma', { sub: 'dodaj', klucz: 'alfa', nazwa: 'Serwer Alfa', emoji: '💎', waluta: 'PLN' });
  await cmd('platforma', { sub: 'dodaj', klucz: 'usdt', nazwa: 'Krypto (USDT)', emoji: '🪙', waluta: 'USDT' });
  await cmd('platforma', { sub: 'dodaj', klucz: 'beta', nazwa: 'Gra Beta', emoji: '🎮', waluta: 'PLN' });
  await cmd('metoda', { sub: 'dodaj', klucz: 'blik', nazwa: 'BLIK', emoji: '📱' });
  await cmd('metoda', { sub: 'dodaj', klucz: 'przelew', nazwa: 'Przelew bankowy', emoji: '🏦' });
  await cmd('metoda', { sub: 'dodaj', klucz: 'krypto', nazwa: 'Krypto', emoji: '🪙' });
  await cmd('kurs', { sub: 'ustaw', platforma: 'alfa', kierunek: 'sell', kurs: 0.85 });
  await cmd('kurs', { sub: 'ustaw', platforma: 'alfa', kierunek: 'buy', kurs: 1.1 });
  await cmd('kurs', { sub: 'ustaw', platforma: 'usdt', kierunek: 'sell', kurs: 3.92 });
  await cmd('kurs', { sub: 'ustaw', platforma: 'usdt', kierunek: 'buy', kurs: 0.245 });
  await cmd('kurs', { sub: 'ustaw', platforma: 'beta', kierunek: 'sell', kurs: 0.8 });
  await cmd('prowizja', { sub: 'ustaw', platforma: 'alfa', kierunek: 'sell', procent: 10, min: 20, max: 5000 });
  await cmd('prowizja', { sub: 'ustaw', platforma: 'alfa', kierunek: 'buy', procent: 8 });
  await cmd('prowizja', { sub: 'ustaw', platforma: 'usdt', kierunek: 'sell', procent: 3, stala: 1 });
  await cmd('prowizja', { sub: 'ustaw', platforma: 'usdt', kierunek: 'buy', procent: 4, min: 50 });
  await cmd('prowizja', { sub: 'ustaw', platforma: 'beta', kierunek: 'sell', procent: 12, warunki: 'Realizacja do 24 h' });
  await cmd('znizka', { sub: 'dodaj', kod: 'ZIMA10', typ: 'percent', wartosc: 2, limit: 50, wygasa: '31.01.2027 23:59', opis: 'Zimowa promocja' });
  await cmd('znizka', { sub: 'dodaj', kod: 'START5', typ: 'fixed', wartosc: 5, platformy: 'alfa', opis: 'Na pierwszą wymianę' });
  await cmd('happyhour', { sub: 'ustaw', wlaczony: true, start: '18:00', koniec: '20:00', prowizja: 5 });
  await H.modal(u.owner, 'evt:createform:3:5000', { name: 'Zimowy konkurs', description: 'Dołącz i wygraj jedną z trzech nagród!', prize: '50 PLN', start: '01.12.2026 18:00', end: '24.12.2026 20:00' });
  await H.modal(u.owner, 'evt:createform:1:0', { name: 'Sylwestrowe losowanie', description: '', prize: 'Ranga VIP na miesiąc', start: '31.12.2026 20:00', end: '01.01.2027 01:00' });
  const ev = await models.Event.findOne({ name: 'Zimowy konkurs' }).lean();
  for (const w of [u.c1, u.c2, u.c3]) await H.button(w, `evt:join:${ev._id}`, null);
  await cmd('zadanie', { sub: 'dodaj', typ: 'invites', tytul: 'Zaproś 5 znajomych', cel: 5, punkty: 50, nagroda: 'Rola Ambasador', opis: 'Zapraszaj znajomych na serwer – liczą się konta starsze niż 7 dni.' });
  await cmd('zadanie', { sub: 'dodaj', typ: 'messages', tytul: 'Aktywność na czacie', cel: 100, punkty: 20, czas: '7d' });
  await cmd('zadanie', { sub: 'dodaj', typ: 'exchanges', tytul: 'Pierwsza wymiana', cel: 1, kwota: 5, opis: 'Zrealizuj pierwszą wymianę i odbierz bonus.' });
  await cmd('polowanie', { sub: 'start', interwal: 30, punkty: 10 });
  await H.modal(u.owner, 'po:form', { user: { users: [u.c1] }, amount: '50', method: 'BLIK', reason: 'Nagroda – Zimowy konkurs' });
  // licznik reakcji
  cfg = await H.cfg();
  const reactMsg = (await H.channel('reactions')).messages.cache.get(cfg.panels.reakcje.messageId);
  [12, 9, 7, 15].forEach((n, k) => ([...reactMsg.reactions.cache.values()][k].count += n));
  const { PANELS, refresh } = R('systems/panels');
  await refresh(guild, ...Object.keys(PANELS));
  await updateConfig(guild.id, { $set: {} });
  // przebudowa panelu reakcji z licznikami
  cfg = await H.cfg();
  await reactMsg.edit(R('systems/reactions').buildPanel(guild, cfg, reactMsg));

  // ── zbiór wiadomości paneli ──
  cfg = await H.cfg();
  const panels = {};
  for (const [type, def] of Object.entries(PANELS)) {
    const ref = cfg.panels[type];
    const ch = guild.channels.cache.get(ref.channelId);
    panels[type] = { label: def.label, channel: ch.name, msg: ch.messages.cache.get(ref.messageId) };
  }

  // ── renderowanie ──
  const names = {
    channel: (id) => guild.channels.cache.get(id)?.name || 'kanał',
    role: (id) => guild.roles.cache.get(id)?.name || 'rola',
    user: (id) => guild.members.cache.get(id)?.displayName || 'użytkownik',
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rel = (t) => {
    const d = t * 1000 - Date.now();
    const a = Math.abs(d) / 60000;
    const txt = a < 60 ? `${Math.round(a)} min` : a < 1440 ? `${Math.round(a / 60)} godz.` : `${Math.round(a / 1440)} dni`;
    return d > 0 ? `za ${txt}` : `${txt} temu`;
  };
  const fmtT = (t, s) => {
    const d = new Date(t * 1000);
    if (s === 'R') return rel(t);
    const o = { timeZone: 'Europe/Warsaw' };
    if (s === 'd') return d.toLocaleDateString('pl-PL', o);
    if (s === 't') return d.toLocaleTimeString('pl-PL', { ...o, hour: '2-digit', minute: '2-digit' });
    return d.toLocaleString('pl-PL', { ...o, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  function inline(s) {
    let h = esc(s);
    const codes = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a>$1</a>')
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="men">#${esc(names.channel(id))}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, (_, id) => `<span class="men">@${esc(names.role(id))}</span>`)
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="men">@${esc(names.user(id))}</span>`)
      .replace(/&lt;t:(\d+)(?::([a-zA-Z]))?&gt;/g, (_, t, s) => `<span class="ts">${esc(fmtT(+t, s))}</span>`)
      .replace(/&lt;a?:(\w+):\d+&gt;/g, ':$1:');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${inline2(codes[i])}</code>`);
  }
  const inline2 = (c) => c.replace(/&lt;t:(\d+)(?::([a-zA-Z]))?&gt;/g, (_, t, s) => esc(fmtT(+t, s)));
  function md(src) {
    const lines = String(src || '').split('\n');
    const outL = [];
    let q = [];
    const flush = () => {
      if (q.length) outL.push(`<div class="bq">${q.join('<br>')}</div>`);
      q = [];
    };
    for (const l of lines) {
      if (l.startsWith('> ') || l === '>') q.push(inline(l.slice(2)));
      else {
        flush();
        outL.push(l ? `<div>${inline(l)}</div>` : '<div class="gap"></div>');
      }
    }
    flush();
    return outL.join('');
  }
  const hex = (n) => `#${Number(n ?? 0x38bdf8).toString(16).padStart(6, '0')}`;
  const BTN = { 1: 'primary', 2: 'secondary', 3: 'success', 4: 'danger', 5: 'secondary' };
  function components(rows) {
    return (rows || [])
      .map((r) => {
        const cs = r.components || [];
        if (cs[0]?.type === 3 || cs[0]?.type === 5)
          return `<div class="row"><div class="select"><span>${cs[0].options?.find((o) => o.default) ? esc(cs[0].options.find((o) => o.default).label) : esc(cs[0].placeholder || 'Wybierz…')}</span><span class="chev">⌄</span></div></div>`;
        return `<div class="row">${cs
          .map((c) => `<span class="btn ${BTN[c.style]}${c.disabled ? ' dis' : ''}">${c.emoji?.name ? `<span class="em">${esc(c.emoji.name)}</span>` : ''}${esc(c.label || '')}${c.style === 5 ? ' <span class="ext">↗</span>' : ''}</span>`)
          .join('')}</div>`;
      })
      .join('');
  }
  function embedHtml(e) {
    return `<div class="embed" style="border-color:${hex(e.color)}">
      ${e.title ? `<div class="title">${inline(e.title)}</div>` : ''}
      ${e.description ? `<div class="desc">${md(e.description)}</div>` : ''}
      ${(e.fields || []).map((f) => `<div class="field"><div class="fname">${inline(f.name)}</div><div class="fval">${md(f.value)}</div></div>`).join('')}
      ${e.image?.url ? `<img class="img" src="${esc(e.image.url)}">` : ''}
      ${e.footer?.text ? `<div class="foot">${esc(e.footer.text)}${e.timestamp ? ' • Dzisiaj o 21:00' : ''}</div>` : ''}
    </div>`;
  }
  const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '..', 'assets', 'emoji', 'wintercode_w.png')).toString('base64');
  function card(p) {
    const m = p.msg;
    return `<section class="card">
      <div class="chan"># ${esc(p.channel)}</div>
      <div class="msg"><img class="av" src="${logo}">
        <div class="body"><div class="who"><span class="name">WinterCode × monkey</span><span class="bot">✓ APP</span><span class="time">Dzisiaj o 21:00</span></div>
        ${m.content ? `<div class="desc">${md(m.content)}</div>` : ''}
        ${(m.embeds || []).map(embedHtml).join('')}
        ${components(m.components)}
        ${[...(m.reactions?.cache?.values() || [])].length ? `<div class="reacts">${[...m.reactions.cache.values()].map((r) => `<span class="react"><span class="em">${esc(r.emoji.name)}</span>${r.count}</span>`).join('')}</div>` : ''}
        </div></div></section>`;
  }
  const CSS = `
  *{box-sizing:border-box}body{margin:0;background:#1e1f22;font-family:"Noto Sans","DejaVu Sans",sans-serif,"Noto Color Emoji";color:#dbdee1;font-size:15px;line-height:1.375}
  .wrap{width:560px;padding:14px}
  h1{font-size:19px;margin:6px 4px 14px;color:#fff}h1 small{display:block;font-size:12.5px;color:#949ba4;font-weight:400;margin-top:3px}
  .card{background:#313338;border-radius:10px;margin-bottom:14px;overflow:hidden}
  .chan{padding:9px 14px;border-bottom:1px solid #26272b;color:#f2f3f5;font-weight:600;font-size:14.5px}
  .msg{display:flex;gap:12px;padding:12px 14px 14px}
  .av{width:40px;height:40px;border-radius:50%;background:#0f172a;flex:none}
  .body{min-width:0;flex:1}
  .who{display:flex;align-items:center;gap:6px;margin-bottom:4px}.name{color:#7dd3fc;font-weight:600}
  .bot{background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:1px 4px;border-radius:3px}.time{color:#949ba4;font-size:12px}
  .embed{background:#2b2d31;border-left:4px solid;border-radius:4px;padding:10px 14px 12px 12px;margin-top:2px;max-width:470px}
  .title{color:#fff;font-weight:700;margin-bottom:6px;font-size:15.5px}
  .desc{font-size:14px;color:#dbdee1}.desc div{min-height:1em}.gap{height:8px}
  .bq{border-left:4px solid #4e5058;padding:0 0 0 10px;margin:2px 0}
  .field{margin-top:9px}.fname{font-weight:700;color:#fff;font-size:14px;margin-bottom:2px}.fval{font-size:14px}
  .foot{color:#b5bac1;font-size:12px;margin-top:10px}
  code{background:#1e1f22;border-radius:3px;padding:0 3px;font-size:13px;font-family:"DejaVu Sans Mono",monospace,"Noto Color Emoji"}
  b{color:#fff}.men{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}.ts{background:#3f4147;border-radius:3px;padding:0 2px}
  a{color:#00a8fc}
  .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
  .btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:4px;color:#fff;font-size:14px;font-weight:500}
  .primary{background:#5865f2}.secondary{background:#4e5058}.success{background:#248046}.danger{background:#da373c}.dis{opacity:.5}
  .ext{font-size:12px}
  .select{display:flex;justify-content:space-between;align-items:center;width:100%;max-width:470px;height:40px;background:#1e1f22;border:1px solid #1e1f22;border-radius:4px;padding:0 12px;color:#949ba4;font-size:14.5px}
  .chev{font-size:18px}
  .reacts{display:flex;gap:6px;margin-top:8px}.react{background:#2b2d31;border:1px solid #3f4147;border-radius:8px;padding:2px 7px;font-size:13px;display:flex;gap:5px;align-items:center}
  `;
  const GROUPS = [
    ['1-wymiana', '💱 Wymiana i prowizje', ['wymiana', 'lista-prowizji', 'oblicz-prowizje', 'panel-klienta', 'dodaj-dane', 'znizki']],
    ['2-pomoc-zaufanie', '🎄 Pomoc i ✅ zaufanie', ['ticket', 'middleman', 'rekrutacja', 'opinie', 'reakcje']],
    ['3-eventy', '🎉 Eventy i nagrody', ['event', 'zadania', 'polowanie', 'kalendarz', 'happy-hour', 'wyplaty']],
    ['4-lobby-bezpieczenstwo', '👋 Lobby i 🛡️ bezpieczeństwo', ['regulamin', 'zaproszenia', 'blacklista', 'oszusci']],
  ];
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 560, height: 800 }, deviceScaleFactor: 2 });
  const files = [];
  let all = '';
  for (const [file, title, types] of GROUPS) {
    const body = `<div class="wrap"><h1>${title}<small>Podgląd paneli – przykładowe kursy, kody i eventy (ustawiasz je sam)</small></h1>${types.map((t) => card(panels[t])).join('')}</div>`;
    all += body;
    const html = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
    await page.setContent(html, { waitUntil: 'load' });
    const p = path.join(OUT, `${file}.png`);
    await page.screenshot({ path: p, fullPage: true });
    files.push(p);
  }
  fs.writeFileSync(path.join(OUT, 'wszystkie-panele.html'), `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Podgląd paneli</title><style>${CSS}.wrap{margin:0 auto;max-width:560px;width:auto}</style></head><body>${all}</body></html>`);
  await browser.close();
  out(files.join('\n'));
  out('panele:', Object.keys(panels).length);
  await require('mongoose').disconnect();
  await repl.stop();
  process.exit(0);
})().catch((e) => {
  process.stdout.write('CRASH ' + e.stack + '\n');
  process.exit(2);
});
