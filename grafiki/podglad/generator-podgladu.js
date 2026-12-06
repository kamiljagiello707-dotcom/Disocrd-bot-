// Podgląd wiadomości konkursu i promocji w stylu Discorda (mock HTML -> PNG)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const repo = '/home/user/Disocrd-bot-';
const config = require(repo + '/src/config.js');
const OUT = process.argv[2];
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const accent = '#' + config.color.toString(16).padStart(6, '0');
const S = config.sep;
const fancy = (s) => s.toUpperCase().replace(/[EĘ]/g, 'Ɛ').replace(/Ó/g, 'O').replace(/Ż|Ź/g, 'Z');
const avatar = b64(repo + '/grafiki/wintercode/wintercode-ikona-sniezynka.png');

// minimalny "markdown" Discorda
function md(s) {
  return s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[\[ts:(.+?)\]\]/g, '<span class="ts">$1</span>')
    .replace(/\[\[@(.+?)\]\]/g, '<span class="mention">@$1</span>');
}
const quote = (lines) => `<div class="quote">${lines.map(md).join('<br>')}</div>`;
const sepEl = '<div class="sep"></div>';
const btn = (label, emoji, style, disabled) => `<div class="btn ${style} ${disabled ? 'dis' : ''}"><span class="em">${emoji}</span>${md(label)}</div>`;

function container({ title, blocks, buttons, banner, color = accent }) {
  return `<div class="container" style="border-left-color:${color}">
    <div class="codeblock">${config.brandEmoji} ${S} ${config.brand}  ✖\n${fancy(title)}</div>
    ${blocks.map((b) => sepEl + b).join('')}
    ${sepEl}${buttons.map((r) => `<div class="row">${r}</div>`).join('')}
    ${sepEl}<img class="banner" src="${banner}">
    ${sepEl}<div class="footer">© ${config.shopName}™ ${S} 6 grudnia 2026 18:40</div>
  </div>`;
}

function page(inner, extra = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#313338;font-family:Inter,'Noto Color Emoji',sans-serif;color:#dbdee1;font-size:16px;-webkit-font-smoothing:antialiased}
  #c{width:620px;padding:18px 16px 22px 16px}
  .msg{display:flex;gap:14px}
  .av{width:42px;height:42px;border-radius:50%;flex:none}
  .head{display:flex;align-items:center;gap:6px;margin-bottom:6px}
  .name{color:#f2f3f5;font-weight:600}
  .tag{background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px}
  .time{color:#949ba4;font-size:12px;margin-left:4px}
  .container{background:#393a41;border-radius:8px;border-left:4px solid;padding:14px 16px;width:500px;box-sizing:border-box}
  .codeblock{background:#2b2d31;border:1px solid #1e1f22;border-radius:4px;padding:8px 10px;font-family:'JetBrains Mono','Noto Color Emoji',monospace;font-size:13.5px;white-space:pre;color:#dbdee1;line-height:1.45}
  .sep{height:1px;background:#4e5058;margin:12px 0}
  .quote{border-left:4px solid #4e5058;padding-left:12px;line-height:1.55;font-size:15px}
  code{background:#2b2d31;border:1px solid #1e1f22;border-radius:4px;padding:0 4px;font-family:'JetBrains Mono',monospace;font-size:13px}
  .ts{background:#4e505899;border-radius:3px;padding:0 2px}
  .mention{background:#5865f24d;color:#c9cdfb;border-radius:3px;padding:0 2px;font-weight:500}
  .row{display:flex;gap:8px;margin:6px 0}
  .btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:8px;font-size:14px;font-weight:500;color:#fff}
  .btn .em{font-size:15px}
  .success{background:#00863a}.secondary{background:#4e5058}.dis{opacity:.5}
  .banner{width:100%;border-radius:8px;display:block}
  .footer{font-size:12px;color:#949ba4}
  .ping{color:#c9cdfb;margin-bottom:8px}
  </style></head><body><div id="c"><div class="msg"><img class="av" src="${avatar}"><div>
    <div class="head"><span class="name">${config.shopName} ${S} Bot</span><span class="tag">APL.</span><span class="time">06.12.2026 18:40</span></div>
    ${extra}${inner}</div></div></div></body></html>`;
}

const konkurs = container({
  title: 'Konkurs',
  blocks: [quote([
    `🎁 ${S} **Nagrodą w konkursie jest:** \`Bot Exchange\``,
    `👥 ${S} **Nagrodę może wygrać:** \`2 osoby\``,
    `⏰ ${S} **Koniec:** [[ts:za 1 dzień]] ([[ts:poniedziałek, 7 grudnia 2026 18:40]])`,
    `✅ ${S} **Wymagania:** [[@Zweryfikowany]] + \`zaproś 1 osobę\``,
    `👑 ${S} **Organizator:** [[@WinterCode]]`,
  ])],
  buttons: [btn('Kliknij, aby dołączyć do konkursu!', '🎉', 'success'), btn('W konkursie wzięło udział 74 osób!', '👥', 'secondary', true)],
  banner: b64(repo + '/assets/konkurs.png'),
});

const konkursEnd = container({
  title: 'Konkurs zakończony',
  color: '#64748b',
  blocks: [quote([
    `🎁 ${S} **Nagrodą w konkursie jest:** \`Bot Exchange\``,
    `👥 ${S} **Nagrodę może wygrać:** \`2 osoby\``,
    `⏰ ${S} **Zakończono:** [[ts:poniedziałek, 7 grudnia 2026 18:40]]`,
    `✅ ${S} **Wymagania:** [[@Zweryfikowany]] + \`zaproś 1 osobę\``,
    `👑 ${S} **Organizator:** [[@WinterCode]]`,
  ]), quote([`🏆 ${S} **Zwycięzcy:** [[@kacper]], [[@ola_dev]]`])],
  buttons: [btn('Konkurs zakończony', '🔒', 'secondary', true), btn('W konkursie wzięło udział 74 osób!', '👥', 'secondary', true)],
  banner: b64(repo + '/assets/konkurs.png'),
});

const promo = container({
  title: 'Promocja',
  blocks: [
    quote([
      `🛒 ${S} **Produkt:** \`Bot Exchange\``,
      `💸 ${S} **Cena:** ~~30 zł~~ ➜ **10 zł**`,
      `🏷️ ${S} **Kod rabatowy:** \`ZIMA10\``,
      `⏰ ${S} **Promocja kończy się:** [[ts:za 23 godziny]] ([[ts:7 grudnia 2026 18:40]])`,
      `📦 ${S} **Liczba sztuk:** \`7/10\``,
    ]),
    quote(['💱 Automatyczny system wymian', '🎫 Integracja z ticketami', '🛠️ Pomoc przy instalacji']),
    quote([`🎫 ${S} Kliknij **Kup teraz!** – otworzy się ticket z zamówieniem.`]),
  ],
  buttons: [btn('Kup teraz!', '🛒', 'success')],
  banner: b64(repo + '/assets/promocja.png'),
});

const pingEl = (r) => `<div class="ping"><span class="mention">@${r}</span></div>`;
const jobs = [
  ['podglad-konkurs', page(konkurs, pingEl('Konkursy'))],
  ['podglad-konkurs-zakonczony', page(konkursEnd)],
  ['podglad-promocja', page(promo, pingEl('Promocje'))],
];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 620, height: 600 } });
  for (const [name, html] of jobs) {
    const p = await ctx.newPage();
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    await p.locator('#c').screenshot({ path: path.join(OUT, name + '.png') });
    await p.close();
    console.log('✔', name);
  }
  await browser.close();
})();
