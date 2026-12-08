// Podgląd: składa PRAWDZIWE wiadomości bota (te same widoki co w funkcjach) i renderuje je jak Discord.
// Uruchom: node preview/generate.js  →  preview/index.html
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

process.env.DB_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'preview-')), 'db.json');

const config = require('../config');
const emojis = require('../utils/emojis');
const builder = require('../utils/messageBuilder');
const { renderMessage, makeMarkdown, esc } = require('../utils/discordHtml');
const m = require('../tests/mocks');

// Emotki z assets/emojis (lokalne pliki zamiast CDN Discorda).
const icons = emojis.localIcons();
const idToFile = new Map();
emojis.setLoaded(Object.fromEntries(icons.map((icon, i) => {
  const id = String(900000 + i);
  idToFile.set(id, path.relative(__dirname, icon.file));
  return [icon.name, { id, name: `${config.emojiPrefix}${icon.name}`, animated: icon.animated }];
})));

// Builder przyjmuje tylko http(s)/attachment, więc avatary mają adres https://preview.local/…, podmieniany w HTML.
const avatar = (letter, color) => `https://preview.local/${letter}/${color.slice(1)}`;
const avatarData = (letter, color) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${color}"/><text x="40" y="52" font-size="36" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">${letter}</text></svg>`)}`;

// Atrapy serwera, ról i danych sklepu.
const guild = m.makeGuild({ name: 'ChristmasShop' });
guild.memberCount = 8421;
const staffRole = m.makeRole(guild, 'Obsługa', 10);
staffRole.color = 0xd62828;
const sellerRole = m.makeRole(guild, 'Sprzedawca', 9);
const notifyRole = m.makeRole(guild, 'Dostawy', 3);
notifyRole.color = 0xf4a261;
const author = m.makeMember(guild, m.makeUser('renifer_rudolf', { createdAt: Date.now() - 400 * 86400000 }));
author.user.displayAvatarURL = () => avatar('R', '#2a9d8f');
const staff = m.makeMember(guild, m.makeUser('mikolaj'), { roles: [staffRole, sellerRole] });
staff.user.displayAvatarURL = () => avatar('M', '#d62828');
staff.displayName = 'Mikołaj';
const ticketChannel = m.makeChannel(guild, 'zakup-0001-reniferrudolf');
const lcChannel = m.makeChannel(guild, 'opinie');
config.roles.staff = [staffRole.id];
config.roles.seller = [sellerRole.id];
config.legitcheck.channelId = lcChannel.id;
config.welcome = { ...config.welcome, rulesChannelId: '1', shopChannelId: '2' };
config.roleSelect.roles[0].roleId = notifyRole.id;
config.roleSelect.roles[1].roleId = notifyRole.id;
for (const k of ['tickets', 'shop', 'legitcheck', 'staffPanel', 'clientPanel', 'payments', 'rules', 'blacklist', 'welcome', 'verification', 'roleSelect', 'invites', 'partnerships', 'settlements']) config[k].banner = 'preview/baner-demo.png';

const shop = require('../database/shop');
const now = Date.now();
shop.addOrder({ clientId: author.id, sellerId: staff.id, product: 'Nitro Boost 1M', qty: 1, amount: 19.99, method: 'blik', createdAt: now - 86400000 * 3 });
shop.addOrder({ clientId: author.id, sellerId: staff.id, product: 'Netflix Premium 1M', qty: 2, amount: 25.98, method: 'paypal', createdAt: now - 86400000 });
shop.addOrder({ clientId: staff.id, sellerId: staff.id, product: 'ChatGPT Plus 1M', qty: 1, amount: 39.99, method: 'litecoin' });
for (const [p, a, d] of [['Nitro Boost 1M', 19.99, 3], ['Netflix Premium 1M', 12.99, 1], ['Spotify Premium 3M', 14.99, 0]]) shop.addLegitCheck({ authorId: author.id, sellerId: staff.id, qty: 1, product: p, method: 'BLIK', amount: a, createdAt: now - 86400000 * d });
shop.addBalance(staff.id, 24, 'Partnerstwo: zimowo');

const tViews = require('../features/tickety/views');
const vViews = require('../features/weryfikacja/views');
const feat = (n) => require(`../features/${n}`);
const f = require('../utils/format');

const ticket = {
  channelId: ticketChannel.id, number: 1, userId: author.id, category: 'zakup', priority: 'normalny',
  fields: { produkt: 'Nitro Boost 1M', ilosc: '1', metoda: 'blik' },
  reportedId: null, claimedBy: staff.id, members: [], status: 'open', createdAt: now - 120000,
};
const order = shop.orders()[0];
const blEntry = { userId: author.id, reason: 'Próba oszustwa', byId: staff.id, createdAt: now - 3600000, active: true };
const payoutReq = { id: 'abc', userId: staff.id, amount: 24, method: 'blik', details: '500 600 700', status: 'pending', createdAt: now };
const nitroCat = config.shop.categories[0];

// Każdy wpis: [opis, wiadomość, ephemeral?]
const scenes = [
  ['Nasze produkty', [
    ['Panel produktów', feat('sklep').views.panel(guild)],
    ['Po wyborze kategorii', feat('sklep').views.categoryView(guild, nitroCat), true],
    ['Produkty z przyciskiem „Kup teraz”', feat('sklep').views.productsView(guild, { ...nitroCat.subcategories[0], categoryId: 'nitro' }, 0), true],
  ]],
  ['Tickety', [
    ['Panel ticketów', tViews.panel(guild)],
    ['Ticket zakupu (formularz wypełniony z produktu)', tViews.ticketMessage(guild, ticket, { avatar: author.user.displayAvatarURL(), pings: [{ user: author.id }, { role: staffRole.id }] })],
    ['Potwierdzenie zamówienia + wzór legit checka', tViews.orderConfirmed(guild, order)],
  ]],
  ['Legit check i Dzienne LC', [
    ['Wzór (zawsze ostatnia wiadomość na kanale opinii)', feat('legitcheck').views.panel(guild)],
    ['Dzienne podsumowanie', feat('legitcheck').views.dailyView(guild, require('../features/legitcheck/service').dailySummary())],
  ]],
  ['Panel klienta', [
    ['Panel', feat('panelklienta').views.panel(guild)],
    ['Moje statystyki', feat('panelklienta').views.statsView(guild, author.user), true],
    ['Historia zakupów', feat('panelklienta').views.historyView(guild, author.id, 0, true), true],
    ['Topka klientów', feat('panelklienta').views.topView(guild, author.id), true],
    ['Klucz przeniesienia', feat('panelklienta').views.keyView(guild, 'XMAS-4F2A9C-B71E03', true), true],
  ]],
  ['Nasza kadra', [
    ['Panel', feat('kadra').views.panel(guild)],
    ['Karta sprzedawcy', feat('kadra').views.sellerView(guild, staff, 0), true],
  ]],
  ['Informacje', [
    ['Nasze statystyki (odświeżane co 5 min)', feat('statystyki').views.panel(guild)],
    ['Metody płatności', feat('platnosci').views.panel(guild)],
    ['Regulamin', feat('regulamin').views.panel(guild)],
    ['Regulamin – sekcja', feat('regulamin').views.sectionView(guild, 0, true), true],
  ]],
  ['Społeczność', [
    ['Powitalnia', feat('powitalnia').views.welcome(guild, author)],
    ['Weryfikacja', vViews.panel(guild)],
    ['Zaznacz role', feat('zaznaczrole').views.panel(guild)],
    ['Zaproszenia', feat('zaproszenia').views.panel(guild)],
    ['Moje zaproszenia', feat('zaproszenia').views.mineView(guild, staff.id), true],
  ]],
  ['Partnerstwa i rozliczenia', [
    ['Partnerstwa', feat('partnerstwa').views.panel(guild)],
    ['Log partnerstwa', feat('partnerstwa').views.logView(guild, { makerId: staff.id, code: 'zimowo' }, { name: 'Zimowa Kraina', members: 1520 }, 24)],
    ['Rozliczenia', feat('rozliczenia').views.panel(guild)],
    ['Moje saldo', feat('rozliczenia').views.balanceView(guild, staff.id), true],
    ['Prośba o wypłatę (kanał administracji)', feat('rozliczenia').views.requestView(guild, payoutReq)],
  ]],
  ['Administracja', [
    ['Panel zarządzania', feat('adminpanel').views.panel(guild)],
    ['Statystyki dnia', feat('adminpanel').views.todayView(guild), true],
    ['Karta blacklisty', feat('blacklista').views.card(guild, blEntry, author.user.displayAvatarURL())],
    ['Po usunięciu z blacklisty (przyciski wyłączone)', feat('blacklista').views.card(guild, { ...blEntry, active: false, removedAt: now, removedBy: staff.id }, author.user.displayAvatarURL())],
    ['Błąd (ephemeral)', builder.error(guild, 'Masz już otwarte zgłoszenie. Dokończ je, zanim otworzysz nowe.', 'Tickety'), true],
    ['Sukces (ephemeral)', builder.success(guild, 'Zapisano zamówienie: **Nitro Boost 1M** za __19,99 zł__.', 'Tickety'), true],
  ]],
];

const modals = [
  ['Formularz zakupu (wypełniony z „Kup teraz”)', tViews.formModal(config.tickets.categories[0], { produkt: 'Nitro Boost 1M', ilosc: '1' }).toJSON()],
  ['Potwierdzenie zamówienia (obsługa)', tViews.confirmModal(ticket).toJSON()],
  ['Weryfikacja', vViews.challengeModal({ token: 'x', a: 7, b: 5 }).toJSON()],
];

const users = { [author.id]: 'renifer_rudolf', [staff.id]: 'Mikołaj' };
const ctx = {
  emojiUrl: (id) => idToFile.get(id) ?? '',
  user: (id) => users[id] ?? 'użytkownik',
  role: (id) => { const r = guild.roles.cache.get(id); return { name: r?.name ?? 'rola', color: r?.color || 0x99aab5 }; },
  channel: (id) => guild.channels.cache.get(id)?.name ?? 'regulamin',
  mediaUrl: (url) => {
    if (url.startsWith('attachment://')) return path.basename(url.slice(13));
    const a = /^https:\/\/preview\.local\/(\w)\/(\w+)$/.exec(url);
    return a ? avatarData(a[1], `#${a[2]}`) : url;
  },
  file: (url) => ({ name: url.replace('attachment://', ''), size: '18 KB' }),
};

const botAvatar = avatarData('B', '#4e5058');
const md = makeMarkdown(ctx);

function modalHtml(title, modal) {
  const comps = modal.components.map((l) => {
    const c = l.component;
    let input = '';
    if (c.type === 4) input = `<div class="minput${c.style === 2 ? ' para' : ''}">${esc(c.value ?? c.placeholder ?? '')}</div>`;
    else if (c.type === 3) {
      const def = c.options.find((o) => o.default);
      input = `<div class="select"><span>${def ? `<img class="emoji" src="${ctx.emojiUrl(def.emoji?.id)}"> ` : ''}${esc(def ? def.label : c.placeholder)}</span><span class="chev">⌄</span></div><div class="opts">${c.options.map((o) => `<div class="opt"><img class="emoji" src="${ctx.emojiUrl(o.emoji?.id)}"><div><div>${esc(o.label)}</div><div class="sub">${esc(o.description)}</div></div></div>`).join('')}</div>`;
    } else if (c.type === 5) input = `<div class="select"><span>${esc(c.placeholder)}</span><span class="chev">⌄</span></div>`;
    return `<div class="mlabel"><div class="lt">${esc(l.label)}${(c.required ?? true) ? ' <span class="req">*</span>' : ''}</div><div class="sub">${esc(l.description ?? '')}</div>${input}</div>`;
  }).join('');
  return `<div class="scene"><div class="cap">${esc(title)}</div><div class="modal"><div class="mt">${esc(modal.title)}</div>${comps}<div class="mfoot"><span class="btn link">Anuluj</span><span class="btn primary">Wyślij</span></div></div></div>`;
}

let msgs = '';
for (const [section, list] of scenes) {
  msgs += `<h2 class="sec">${esc(section)}</h2>`;
  for (const [caption, payload, eph] of list) {
    const json = payload.components.map((c) => c.toJSON());
    msgs += `<div class="scene"><div class="cap">${esc(caption)}</div>${renderMessage({ author: config.botName, avatar: botAvatar, bot: true, timestamp: now, components: json }, ctx)}${eph ? '<div class="eph">👁 Tylko Ty widzisz tę wiadomość · <a>Odrzuć wiadomość</a></div>' : ''}</div>`;
  }
}
msgs += '<h2 class="sec">Formularze</h2>' + modals.map(([t, mo]) => modalHtml(t, mo)).join('');

const base = fs.readFileSync(path.join(__dirname, '..', 'utils', 'discordHtml.js'), 'utf8');
const css = /const CSS = `([\s\S]*?)`;/.exec(base)[1];
const extra = `.sec{color:#f2f3f5;font-size:13px;letter-spacing:.06em;text-transform:uppercase;margin:28px 16px 4px;color:#949ba4}.scene{margin:6px 0 18px}.cap{font-size:12px;color:#80848e;padding:0 16px 0 72px}
.eph{font-size:12px;color:#949ba4;padding:0 16px 0 72px}.modal{background:#313338;border:1px solid #1e1f22;border-radius:12px;max-width:440px;margin:6px 16px 6px 72px;padding:20px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.mt{font-size:20px;font-weight:700;color:#f2f3f5;margin-bottom:12px}.mlabel{margin:12px 0}.lt{font-size:15px;font-weight:600;color:#f2f3f5}.req{color:#f23f42}
.minput{background:#1e1f22;border-radius:8px;padding:10px;margin-top:6px;min-height:40px;color:#b5bac1}.minput.para{min-height:80px}.mlabel .select{margin-top:6px}
.opts{background:#2b2d31;border:1px solid #1e1f22;border-radius:8px;margin-top:4px}.opt{display:flex;gap:8px;padding:6px 10px;align-items:center}.opt .emoji{width:20px;height:20px}
.mfoot{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}@media (max-width:520px){.cap,.eph{padding-left:54px}.modal{margin-left:10px;margin-right:10px}}`;

const html = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Podgląd wiadomości bota</title><style>${css}${extra}</style></head><body><div class="wrap"><div class="chan"># podgląd-wiadomości-bota</div>${msgs}</div></body></html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('Zapisano preview/index.html');
