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

// Atrapy serwera i ról.
const guild = m.makeGuild({ name: 'Moja Społeczność' });
const staffRole = m.makeRole(guild, 'Obsługa', 10);
staffRole.color = 0x5865f2;
const verifiedRole = m.makeRole(guild, 'Zweryfikowany', 20);
verifiedRole.color = 0x57f287;
const author = m.makeMember(guild, m.makeUser('jan_kowalski', { createdAt: Date.now() - 400 * 86400000 }));
author.user.displayAvatarURL = () => avatar('J', '#e67e22');
const staff = m.makeMember(guild, m.makeUser('ola'), { roles: [staffRole] });
const ticketChannel = m.makeChannel(guild, 'pomoc-0001-jankowalski');
const logChannel = m.makeChannel(guild, 'logi-ticketów');
Object.assign(config.tickets, { staffRoleIds: [staffRole.id], banner: 'preview/baner-demo.png' });
Object.assign(config.verification, { verifiedRoleId: verifiedRole.id, rulesChannelId: '123', banner: '' });

const tViews = require('../features/tickety/views');
const vViews = require('../features/weryfikacja/views');
const f = require('../utils/format');

const now = Date.now();
const ticket = {
  channelId: ticketChannel.id, number: 1, userId: author.id, category: 'pomoc', priority: 'normalny',
  fields: { temat: 'Nie widzę kanału #ogólny', opis: 'Po wejściu na serwer nie widzę kanału ogólnego.\nRole mam nadane, odświeżałem aplikację.' },
  reportedId: null, claimedBy: null, members: [], status: 'open', createdAt: now - 120000,
};
const claimed = { ...ticket, claimedBy: staff.id };
const closed = { ...claimed, closedBy: staff.id, closeReason: 'Sprawa została rozwiązana.', closedAt: now };

// Każdy wpis: [opis, autor, wiadomość, ephemeral?]
const transcriptFile = Buffer.from('<html></html>');
const scenes = [
  ['Tickety', [
    ['Panel ticketów (kanał panelu)', tViews.panel(guild)],
    ['Wiadomość w kanale zgłoszenia', tViews.ticketMessage(guild, ticket, { avatar: author.user.displayAvatarURL(), pings: [{ user: author.id }, { role: staffRole.id }] })],
    ['Po przejęciu (ta sama wiadomość, odświeżona)', tViews.ticketMessage(guild, claimed, { avatar: author.user.displayAvatarURL() })],
    ['Informacja: przejęcie', tViews.notice(guild, [f.line(':support:', `<@${staff.id}> zajmuje się tym zgłoszeniem.`)])],
    ['Informacja: dodanie osoby', tViews.notice(guild, [f.fieldRaw(':plus:', 'Dodano', `<@${author.id}>`), f.fieldRaw(':support:', 'Przez', `<@${staff.id}>`)])],
    ['Odpowiedź ephemeral: sukces', builder.success(guild, `Utworzono zgłoszenie **#0001**: <#${ticketChannel.id}>.`, 'Tickety'), true],
    ['Odpowiedź ephemeral: błąd', builder.error(guild, `Masz już otwarte zgłoszenie: <#${ticketChannel.id}>. Dokończ je, zanim otworzysz nowe.`, 'Tickety'), true],
    ['Informacja: zamykanie', tViews.notice(guild, [f.line(':klodka_zamknieta:', `Zgłoszenie zostanie zamknięte ${f.ts(now + 5000, 'R')}.`), f.field(':olowek:', 'Powód', 'Sprawa została rozwiązana.')])],
    ['Log: otwarcie', tViews.logOpen(guild, ticket)],
    ['Log: zamknięcie z transkryptem', tViews.logClose(guild, closed, transcriptFile)],
    ['DM do autora po zamknięciu', tViews.dmClosed(guild, closed, transcriptFile)],
  ]],
  ['Weryfikacja', [
    ['Panel weryfikacji', vViews.panel(guild)],
    ['Błąd: zła odpowiedź', builder.error(guild, 'Zła odpowiedź. Zostało prób: **2**. Użyj przycisku **Zweryfikuj się** jeszcze raz.', 'Weryfikacja'), true],
    ['Sukces', builder.success(guild, 'Weryfikacja zakończona. Masz teraz dostęp do serwera – **miłej zabawy**!', 'Weryfikacja'), true],
    ['Log weryfikacji', vViews.log(guild, author)],
  ]],
];

const modals = [
  ['Formularz: Pomoc', tViews.formModal(config.tickets.categories[0]).toJSON()],
  ['Formularz: Zgłoszenie użytkownika', tViews.formModal(config.tickets.categories[1]).toJSON()],
  ['Formularz: Zamknięcie', tViews.closeModal('1').toJSON()],
  ['Formularz: Weryfikacja', vViews.challengeModal({ token: 'x', a: 7, b: 5 }).toJSON()],
];

const users = { [author.id]: 'jan_kowalski', [staff.id]: 'ola' };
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
