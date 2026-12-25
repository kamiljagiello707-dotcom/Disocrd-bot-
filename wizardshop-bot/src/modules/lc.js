// 🔮 WizardShop︲LEGIT CHECKI: kanał z wzorem (panel zawsze na dole), sprawdzanie +rep, PV dla sprzedawcy, zły wzór = podpowiedź, która sama znika.
// Dobry LC bot wrzuca jeszcze raz przez webhook – z nickiem i awatarem klienta (services/webhook.js) – i daje pod nim reakcję. Po wydaniu zamówienia klient dostaje na ticket i PV gotowy wzór do skopiowania,
// a po +rep jego ticket zamyka się sam. Bez +rep: przypomnienie po X h i samo zamknięcie po Y h (config.lc) – bot nigdy nie wystawia LC za klienta.
// Nowy rekord dnia → wiadomość na kanale LC.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const ustawienia = require('../services/ustawienia.js');
const webhook = require('../services/webhook.js');
const { LegitCheck, Counter, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const L = config.lc;
const H = 60 * 60 * 1000;
const WZOR = ui.fill(L.pattern, { currency: config.currency });
const PRZYKLAD = ui.fill(L.example, { currency: config.currency });
const lcTxt = (n) => ui.odm(n, 'legit check', 'legit checki', 'legit checków');

// +rep @sprzedawca x1 Nitro Boost 1M [BLIK] [18.00 PLN] („x1” nie jest obowiązkowe, a kwota i metoda mogą być zamienione miejscami)
const POCZATEK = /^\+rep\s+(?:<@!?(\d{17,20})>|@([a-z0-9_.]{2,32}))\s+(?:x\s?\d{1,3}\s+)?(.+)$/i;
const KWOTA = '\\d{1,7}(?:[.,]\\d{1,2})?\\s*(?:pln|zł|zl|eur|usd|gbp|€|£)';
const METODY = [...config.payments.map((m) => m.name), 'przelew', 'crypto', 'krypto', 'bitcoin', 'btc', 'paysafecard'].map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
const KONCOWKI = [
  /^(?<co>.+?)\s*\[\s*(?<a>[^\]]{1,40}?)\s*\]\s*\[\s*(?<b>[^\]]{1,40}?)\s*\]$/, // nawiasy jak we wzorze
  new RegExp(`^(?<co>.+?)\\s+\\[?\\s*(?<a>${METODY})\\s*\\]?\\s+\\[?\\s*(?<b>${KWOTA})\\s*\\]?$`, 'i'), // bez nawiasów: BLIK 50 PLN
  new RegExp(`^(?<co>.+)\\s+\\[?\\s*(?<a>${KWOTA})\\s*\\]?\\s+\\[?\\s*(?<b>[^\\]]{2,40}?)\\s*\\]?$`, 'i'), // bez nawiasów: 50 PLN BLIK
];
function parsuj(txt) {
  const p = POCZATEK.exec(String(txt || '').replace(/\s+/g, ' ').trim());
  if (!p) return null;
  for (const re of KONCOWKI) {
    const m = re.exec(p[3].trim())?.groups;
    if (!m) continue;
    const [method, amountGr] = ui.grosze(m.b) ? [m.a, ui.grosze(m.b)] : [m.b, ui.grosze(m.a)];
    const product = m.co.replace(/^\[|\]$/g, '').trim();
    if (product && amountGr && method.trim().length > 1) return { sellerId: p[1] || null, sellerName: p[2]?.toLowerCase() || null, product: product.slice(0, 200), amountGr, method: method.trim() };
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

// ───────────── PANEL NA KANALE LC ─────────────
// zaczepka, wzór i przykład
const pozycja = (tytul, ikona, tresc) => `${ui.linia(e(ikona), `**${tytul}:**`)}\n${ui.gruby(tresc)}`;
registry.register('lcInfo', async () =>
  ui.panel({ title: config.texts.lc.title, blocks: [ui.zaczepka(config.texts.lc, 'legit', pozycja('Wzór', 'ustawienia', WZOR), '\u200b', pozycja('Przykład', 'lupa', PRZYKLAD))], banner: 'lc', footer: ui.MARKA }),
);

// ───────────── STATYSTYKI DNIA I REKORD ─────────────
async function statyDnia(guildId, day) {
  const [r] = await LegitCheck.aggregate([{ $match: { guildId, day } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { n: r?.n || 0, gr: r?.gr || 0 };
}
// najlepszy dzień → { n, day } (liczony z samych legit checków, więc usunięty LC niczego nie psuje); przed = tylko dni przed tym dniem
async function rekord(guildId, przed) {
  const [r] = await LegitCheck.aggregate([{ $match: { guildId, ...(przed ? { day: { $lt: przed } } : {}) } }, { $group: { _id: '$day', n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 1 }]);
  return r ? { n: r.n, day: r._id } : null;
}
// po każdym LC: licznik w nazwie kanału i wiadomość, gdy dzisiejszy dzień właśnie przebił najlepszy
async function poLc(guild) {
  await liczniki.odswiez(guild, 'lc');
  const dzis = ui.dzien();
  const [{ n }, stary] = await Promise.all([statyDnia(guild.id, dzis), rekord(guild.id, dzis)]);
  if (!stary || stary.n < 3 || n !== stary.n + 1) return;
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  await ch.send(ui.info([ui.quote(`**Mamy nowy rekord!** Dzisiaj wpadło już ${ui.code(lcTxt(n))}!`, e('medal'))], { title: 'Nowy Rekord', footer: 'Legit Check' })).catch(() => {});
  sticky.poWiadomosci(ch, 'lcInfo');
}

// ───────────── PO WYDANIU ZAMÓWIENIA: gotowy wzór na ticket i PV ─────────────
const wzorDla = (sprzedawca, t) => `+rep @${sprzedawca.username} x${t.order?.qty || 1} ${t.order?.name || t.product} [${ustawienia.nazwaMetody(t.method)}] [${ui.zl(t.priceGr)}]`;
const kartaProsby = (guild, tytul, zdanie, opcje) => {
  const url = ids.channelUrl(guild.id, 'lc');
  return ui.panel({
    title: tytul,
    blocks: [ui.zaczepka({ body: zdanie, cta: `**Skopiuj** wzór **__poniżej__** i **wyślij** go na ${ids.channelMention(guild.id, 'lc', '#legit-checki')}!` }, 'tak')],
    rows: url ? [ui.buttons(ui.linkButton(url, 'Przejdź Do Legit Checków', e('legit')))] : [],
    footer: 'Legit Check',
    ...opcje,
  });
};
async function popros(guild, ch, t, sprzedawca, { tytul = 'Zamówienie Zrealizowane', zdanie = '**Wszystko śmiga?** **Zostaw** nam jeszcze __legit checka__ - dla Ciebie to **chwila**, a dla nas __mega pomoc__!' } = {}) {
  const wzor = { content: wzorDla(sprzedawca, t), allowedMentions: { parse: [] } }; // goły tekst – łatwo skopiować na telefonie
  await ch.send(kartaProsby(guild, tytul, zdanie, { banner: 'lc', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  await ch.send(wzor);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user && (await user.send(kartaProsby(guild, tytul, zdanie, { small: true })).catch(() => null))) await user.send(wzor).catch(() => {});
}
// klient milczy X h po wydaniu → jedno przypomnienie (woła je tick ticketów)
async function przypomnij(guild, ch, t) {
  if (!L.remindH || t.lcRemindedAt || Date.now() - t.realizedAt.getTime() < L.remindH * H) return;
  const r = await Ticket.updateOne({ _id: t._id, lcRemindedAt: null }, { lcRemindedAt: new Date() });
  const sprzedawca = r.modifiedCount && (await guild.client.users.fetch(t.realizedBy).catch(() => null));
  if (sprzedawca) await popros(guild, ch, t, sprzedawca, { tytul: 'Przypomnienie', zdanie: '**Czekamy** jeszcze na Twojego __legit checka__! Zajmie Ci to **chwilę**, a ticket od razu się __zamknie__.' });
}
// ticket klienta zamyka się po LC (najpierw ten, który robiła oznaczona osoba)
async function zamknijTicketPoLc(guild, userId, sellerId, numer) {
  const lista = await Ticket.find({ guildId: guild.id, userId, status: 'open', realizedAt: { $ne: null }, refundedAt: null, lcDone: false }).sort({ realizedAt: 1 });
  for (const t of [...lista.filter((x) => x.realizedBy === sellerId), ...lista.filter((x) => x.realizedBy !== sellerId)]) {
    const r = await Ticket.updateOne({ _id: t._id, lcDone: false }, { lcDone: true });
    if (!r.modifiedCount) continue; // wziął go właśnie drugi +rep wysłany w tej samej chwili
    await require('./tickets.js').zaplanujZamkniecie(guild, t, { reason: `Legit Check #${numer}`, delaySec: 15 });
    return t;
  }
  return null;
}

// ───────────── WIADOMOŚCI NA KANALE LC ─────────────
const BLEDY = {
  wzor: '**Coś się** nie zgadza ze __wzorem__!',
  siebie: '**Sobie** legit checka __nie wystawisz__!',
  sprzedawca: '**Oznacz** osobę z __naszej ekipy__!',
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
  const lc = await LegitCheck.create({
    guildId: msg.guild.id, number: await Counter.nastepny(`${msg.guild.id}:lc`), day: ui.dzien(), userId: msg.author.id, sellerId: sprzedawca.id,
    product: d.product, amountGr: d.amountGr, method: d.method, text: msg.content.replace(/\s+/g, ' ').trim().slice(0, 300), messageId: msg.id,
  });
  const wpis = await przeslij(msg, lc);
  await wpis.react(ui.reakcja('legit', L.reaction)).catch(() => {});
  await poLc(msg.guild);
  const t = await zamknijTicketPoLc(msg.guild, msg.author.id, sprzedawca.id, lc.number);
  if (t) await LegitCheck.updateOne({ _id: lc._id }, { ticketCode: t.code });
  await log(
    msg.guild,
    'lc',
    `Legit Check #${lc.number}`,
    [ui.row('Klient', kto(msg.author), e('osoba')), ui.row('Sprzedawca', `<@${sprzedawca.id}>`, e('kadra')), ui.row('Produkt', ui.code(d.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(d.amountGr)), e('pieniadze')), ui.row('Metoda', ui.code(d.method), e('karta')), ui.row('Wiadomość', wpis.url, e('link')), t ? ui.row('ID Ticketa', ui.code(t.code), e('ticket')) : null],
    { user: msg.author },
  );
  await powiadomSprzedawce(msg.guild, sprzedawca, lc);
}

// ten sam LC jeszcze raz, z nickiem i awatarem klienta, a oryginał znika; coś nie wyszło → zostaje wiadomość klienta
async function przeslij(msg, lc) {
  if (!L.webhook) return msg;
  const nowa = await webhook.jako(msg.channel, msg.member, { content: msg.content, files: [...msg.attachments.values()].map((a) => ({ attachment: a.url, name: a.name })) });
  if (!nowa) return msg;
  await LegitCheck.updateOne({ _id: lc._id }, { messageId: nowa.id }); // przed skasowaniem oryginału – inaczej LC zniknąłby razem z nim
  webhook.przeniesione.add(msg.id);
  await msg.delete().catch(() => {});
  sticky.poWiadomosci(msg.channel, 'lcInfo');
  return nowa;
}

// PV dla sprzedawcy: „Nowy Legit Check”
async function powiadomSprzedawce(guild, member, lc) {
  if (L.notifySeller === false) return;
  const ile = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: member.id });
  await member
    .send(ui.panel({ title: 'Nowy Legit Check', small: true, blocks: [[ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Produkt', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')), ui.row('Masz Już', ui.code(lcTxt(ile)), e('legit'))].join('\n')], footer: 'Legit Check' }))
    .catch(() => {});
}

// usunięta wiadomość → LC znika z bazy (liczniki wracają)
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  const lc = await LegitCheck.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id });
  if (!lc) return;
  await liczniki.odswiez(msg.guild, 'lc');
  await log(msg.guild, 'lc', `Usunięty Legit Check #${lc.number}`, [ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Produkt', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze'))]);
}
// zwrot zamówienia → jego legit check znika razem z wiadomością
async function usunPoZwrocie(guild, ticketCode) {
  const lc = await LegitCheck.findOneAndDelete({ guildId: guild.id, ticketCode });
  if (!lc) return;
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const msg = ch && (await ch.messages.fetch(lc.messageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
  await liczniki.odswiez(guild, 'lc');
}

module.exports = { name: 'legit checki', events: { messageCreate, messageDelete }, parsuj, wzorDla, popros, przypomnij, usunPoZwrocie, statyDnia, rekord, lcTxt };
