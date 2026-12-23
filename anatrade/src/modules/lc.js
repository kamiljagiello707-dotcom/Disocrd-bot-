// 🧨 Anatrade™︲LEGIT CHECKI: kanał z wzorem (panel zawsze na dole), sprawdzanie +rep, reakcja pod dobrym LC, PV dla sprzedawcy,
// zły wzór = podpowiedź, która sama znika. Po +rep klienta jego zakończony ticket zamyka się sam.
// AUTO LC: klient nie wystawił +rep w X h po wydaniu kaski → bot wystawia LC (wyraźnie oznaczony jako automatyczny) i zamyka ticket.
// Codziennie po północy: podsumowanie za wczoraj na #logi-lc. Nowy rekord dnia → wiadomość na kanale LC.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const { LegitCheck, Counter, Guild, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');
const { metoda } = require('./payments.js');

const { e } = ui;
const L = config.lc;
const WZOR = ui.fill(L.pattern, { currency: config.currency });
const PRZYKLAD = ui.fill(L.example, { currency: config.currency });
const lcTxt = (n) => ui.odm(n, 'legit check', 'legit checki', 'legit checków');

// +rep @nick 525k$ Anarchia Lifesteal [50.00 PLN] [BLIK]
const POCZATEK = /^\+rep\s+(?:<@!?(\d{17,20})>|@([a-z0-9_.]{2,32}))\s+(.+)$/i;
const Z_KWOTA = [
  /^(.+?)\s*\[\s*([^\]]+?)\s*\]\s*\[\s*([^\]]{2,40}?)\s*\]$/, // nawiasy jak we wzorze
  /^(.+)\s+\[?\s*(\S{0,2}\d{1,7}(?:[.,]\d{1,2})?(?:\s*(?:pln|zł|zl|eur|usd|gbp|€|\$|£))?)\s*\]?\s+\[?\s*([^\]]{2,40}?)\s*\]?$/i, // bez nawiasów (liczy się ostatnia liczba)
];
function parsuj(txt) {
  const p = POCZATEK.exec(String(txt || '').replace(/\s+/g, ' ').trim());
  if (!p) return null;
  for (const re of Z_KWOTA) {
    const m = re.exec(p[3].trim());
    const amountGr = m && ui.grosze(m[2]);
    const product = m && m[1].replace(/^\[|\]$/g, '').trim();
    if (product && amountGr) return { sellerId: p[1] || null, sellerName: p[2]?.toLowerCase() || null, product: product.slice(0, 200), amountGr, method: m[3].trim() };
  }
  return null;
}
// „@nazwa” → członek serwera (najpierw pamięć, potem wyszukanie po nazwie)
async function znajdzSprzedawce(guild, d) {
  if (d.sellerId) return guild.members.fetch(d.sellerId).catch(() => null);
  const pasuje = (m) => m.user.username.toLowerCase() === d.sellerName;
  const lista = guild.members.cache.find(pasuje) ? null : await guild.members.fetch({ query: d.sellerName, limit: 10 }).catch(() => null);
  return guild.members.cache.find(pasuje) || lista?.find(pasuje) || null;
}
// gotowy wzór dla klienta po zakupie
const wzorDla = (sprzedawca, t, nazwa) => `+rep @${sprzedawca} ${nazwa || t.product || 'Zakup'} [${ui.zl(t.priceGr)}] [${metoda(t.method)?.name || t.method || 'BLIK'}]`;

// ───────────── PANEL NA KANALE LC ─────────────
registry.register('lcInfo', async () =>
  ui.panel({
    title: config.texts.lc.title,
    blocks: [[ui.linia(e('olowek'), '**Wzór:**'), `> ${ui.code(WZOR)}`, '', ui.linia(e('info'), '**Przykład:**'), `> ${ui.code(PRZYKLAD)}`].join('\n')],
    banner: 'lc',
    footer: 'Legit Check',
  }),
);

// ───────────── REKORD DNIA ─────────────
// po każdym LC: licznik w nazwie kanału i rekord dnia
async function poLc(guild) {
  await liczniki.odswiez(guild, 'lc');
  const dzien = ui.dzien();
  const n = await LegitCheck.countDocuments({ guildId: guild.id, day: dzien });
  const rek = (await Guild.findOne({ guildId: guild.id }, { records: 1 }).lean())?.records?.lc || { count: 0, day: '' };
  if (n <= rek.count) return;
  await Guild.updateOne({ guildId: guild.id }, { $set: { 'records.lc': { count: n, day: dzien } } });
  // ogłoszenie raz dziennie – przy pierwszym pobiciu rekordu (dalej rekord rośnie po cichu)
  if (rek.day === dzien || rek.count < 3) return;
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  await ch.send(ui.info([ui.quote(`**Mamy nowy rekord!** Dzisiaj wpadło już ${ui.code(lcTxt(n))}.`, e('medal'))], { title: 'Nowy Rekord', footer: 'Legit Check' })).catch(() => {});
  sticky.poWiadomosci(ch, 'lcInfo');
}
async function zapisz(guild, dane) {
  const lc = await LegitCheck.create({ guildId: guild.id, number: await Counter.nastepny(`${guild.id}:lc`), day: ui.dzien(), ...dane });
  await poLc(guild);
  return lc;
}

// zakończony ticket klienta zamyka się po LC (najpierw ten, który robiła oznaczona osoba)
async function zamknijTicketPoLc(guild, userId, sellerId, numer) {
  const lista = await Ticket.find({ guildId: guild.id, userId, status: 'open', realizedAt: { $ne: null }, lcDone: false }).sort({ realizedAt: 1 });
  const t = lista.find((x) => x.realizedBy === sellerId) || lista[0];
  if (!t) return null;
  t.lcDone = true;
  await t.save();
  await require('./tickets.js').zaplanujZamkniecie(guild, t, { reason: `Legit Check #${numer}`, delaySec: 15 });
  return t;
}

// ───────────── WIADOMOŚCI NA KANALE LC ─────────────
const BLEDY = {
  wzor: '**Coś się** nie zgadza ze __wzorem__!',
  siebie: '**Sobie** legit checka __nie wystawisz__!',
  sprzedawca: '**Oznacz** osobę z __naszego zespołu__!',
};
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  sticky.poWiadomosci(msg.channel, 'lcInfo');
  if (ids.isAdmin(msg.member) && !/^\+rep/i.test(msg.content)) return; // administracja może pisać normalnie
  const d = parsuj(msg.content);
  const sprzedawca = d && (await znajdzSprzedawce(msg.guild, d));
  const blad = !d ? 'wzor' : sprzedawca?.id === msg.author.id ? 'siebie' : !sprzedawca || !ids.isTeam(sprzedawca) ? 'sprzedawca' : null;
  if (blad) {
    const odp = await msg.reply(ui.info([ui.quote(BLEDY[blad], e('nie')), '', ui.row('Przykład', ui.code(PRZYKLAD), e('info'))], { title: 'Legit Check', color: ui.KOLORY.err, footer: 'Legit Check', mentions: { repliedUser: true } })).catch(() => null);
    setTimeout(() => {
      msg.delete().catch(() => {});
      odp?.delete().catch(() => {});
    }, L.errorDeleteSec * 1000).unref?.();
    return;
  }
  const lc = await zapisz(msg.guild, { userId: msg.author.id, sellerId: sprzedawca.id, product: d.product, amountGr: d.amountGr, method: d.method, messageId: msg.id });
  await msg.react(ui.reakcja('legit', L.reaction)).catch(() => {});
  const t = await zamknijTicketPoLc(msg.guild, msg.author.id, sprzedawca.id, lc.number);
  if (t) await LegitCheck.updateOne({ _id: lc._id }, { ticketCode: t.code });
  await log(
    msg.guild,
    'lc',
    `Legit Check #${lc.number}`,
    [ui.row('Klient', kto(msg.author), e('osoba')), ui.row('Sprzedawca', `<@${sprzedawca.id}>`, e('support')), ui.row('Kupione', ui.code(d.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(d.amountGr)), e('pieniadze')), ui.row('Metoda', ui.code(d.method), e('karta')), ui.row('Wiadomość', msg.url, e('link')), t ? ui.row('ID Ticketa', ui.code(t.code), e('ticket')) : null],
    { user: msg.author },
  );
  await powiadomSprzedawce(msg.guild, sprzedawca, lc);
}

// PV dla sprzedawcy: „Nowy Legit Check”
async function powiadomSprzedawce(guild, member, lc) {
  if (L.notifySeller === false || !member) return;
  const ile = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: member.id });
  await member
    .send(ui.panel({ title: 'Nowy Legit Check', small: true, blocks: [[ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Kupione', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')), ui.row('Masz Już', ui.code(lcTxt(ile)), e('legit'))].join('\n')], footer: 'Legit Check' }))
    .catch(() => {});
}

// usunięty LC → znika z bazy (liczniki wracają)
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  const lc = await LegitCheck.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id });
  if (!lc) return;
  await liczniki.odswiez(msg.guild, 'lc');
  await log(msg.guild, 'lc', `Usunięty Legit Check #${lc.number}`, [ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Kupione', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze'))]);
}

// ───────────── AUTO LC ─────────────
async function autoLc(guild, t) {
  const r = await Ticket.updateOne({ _id: t._id, lcDone: false }, { lcDone: true });
  if (!r.modifiedCount) return null;
  const lc = await zapisz(guild, { userId: t.userId, sellerId: t.realizedBy, product: t.product || 'Zakup', amountGr: t.priceGr, method: metoda(t.method)?.name || t.method, auto: true, ticketCode: t.code });
  const wiersze = [ui.row('Klient', `<@${t.userId}>`, e('osoba')), ui.row('Sprzedawca', `<@${t.realizedBy}>`, e('support')), ui.row('Kupione', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze'))];
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    const user = await guild.client.users.fetch(t.userId).catch(() => null);
    const msg = await ch.send(ui.panel({ title: `Auto Legit Check #${lc.number}`, small: true, blocks: [{ text: wiersze.join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }], footer: 'Auto Legit Check' })).catch(() => null);
    if (msg) await LegitCheck.updateOne({ _id: lc._id }, { messageId: msg.id });
    sticky.poWiadomosci(ch, 'lcInfo');
  }
  await log(guild, 'lc', `Auto Legit Check #${lc.number}`, [...wiersze, ui.row('ID Ticketa', ui.code(t.code), e('ticket'))]);
  await require('./tickets.js').zaplanujZamkniecie(guild, t, { reason: `Auto Legit Check #${lc.number}`, delaySec: 30 });
  await powiadomSprzedawce(guild, await guild.members.fetch(t.realizedBy).catch(() => null), lc);
  return lc;
}

module.exports = { name: 'legit checki', events: { messageCreate, messageDelete }, parsuj, wzorDla, autoLc, lcTxt };
