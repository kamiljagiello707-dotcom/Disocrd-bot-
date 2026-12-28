// 🍊 OrangeStore︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → narysowana karta (avatar, gwiazdki, co sprzedaje, przyjęta kasa,
// zamówienia, klienci, legitki), a pod przyciskami opinie i ostatnie legitki. Wszystko dzieje się w jednej wiadomości.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna. To, co sprzedaje, każdy ustawia w Panelu Sprzedawcy.
// Zarobku sprzedawcy tu nie ma – widzi go tylko zarząd (modules/zarobki.js). Zwrócone zamówienia same wypadają z liczb.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const malarz = require('../services/malarz.js');
const { Sale, LegitCheck, Review } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const K = config.kadra;

registry.register('kadra', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'kadra')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoby')))], banner: 'kadra', footer: TX.title }));

// ───────────── DANE ─────────────
const umie = (s) => K.skills.filter((x) => s.skills?.includes(x.id));
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');
const opinii = (n) => ui.odm(n, 'opinia', 'opinie', 'opinii');
async function sprzedaz(moje) {
  const [s] = await Sale.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, klienci: { $addToSet: '$clientId' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0, klienci: (s?.klienci || []).filter(Boolean).length };
}
async function oceny(moje) {
  const [o] = await Review.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, quality: { $avg: '$ratings.quality' }, time: { $avg: '$ratings.time' }, process: { $avg: '$ratings.process' } } }]);
  return o ? { ...o, srednia: (o.quality + o.time + o.process) / 3 } : null;
}
const naPiec = (x) => `${x.toFixed(1)}/5`;
// sprzedawca, który dalej jest w ekipie i na serwerze → { s, member } albo null
async function osoba(guild, userId) {
  const s = await sellers.aktywny(guild.id, userId);
  const member = s && (await guild.members.fetch(userId).catch(() => null));
  return member ? { s, member } : null;
}

// ───────────── WIDOKI ─────────────
const powrot = () => ui.button('kd:wroc', TX.back, e('powrot'));
async function wybor(guild) {
  const [lista, ile] = await Promise.all([sellers.aktywni(guild.id), Sale.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$sellerId', n: { $sum: 1 } } }])]);
  const zrobione = new Map(ile.map((x) => [x._id, x.n]));
  const osoby = [];
  for (const s of lista) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (!m) continue;
    const n = zrobione.get(s.userId);
    osoby.push({ label: sellers.czysty(m.displayName), description: [n ? zamowien(n) : '', umie(s).map((x) => x.label).join(', ')].filter(Boolean).join(' • '), value: m.id, emoji: e('osoba') });
  }
  if (!osoby.length) return ui.notice(config.texts.settlements.empty, 'info');
  return ui.panel({ title: TX.title, blocks: [ui.quote(TX.pick, e('osoby'))], rows: [ui.select('kd:os', TX.placeholder, osoby)], ephemeral: true });
}

async function karta(guild, userId) {
  const kto = await osoba(guild, userId);
  if (!kto) return ui.notice(TX.gone, 'err');
  const { s, member } = kto;
  const moje = { guildId: guild.id, sellerId: userId };
  const [sp, lc, oc] = await Promise.all([sprzedaz(moje), LegitCheck.countDocuments(moje), oceny(moje)]);
  const kim = malarz.wizytowka(member);
  const grafika = await malarz.osoba({
    ...kim,
    ranga: { ikona: 'seller', tekst: config.roles.find((r) => r.key === 'seller').name },
    gwiazdki: oc ? { srednia: oc.srednia, podpis: `(${opinii(oc.n)})` } : null,
    chipy: umie(s).map((x) => ({ ikona: x.emoji, tekst: x.label })),
    kafle: sp.n
      ? [
          { ikona: 'pieniadze', wartosc: ui.krotko(sp.gr), dopisek: config.currency, opis: 'Przyjęta Kasa' },
          { ikona: 'koszyk', wartosc: String(sp.n), opis: 'Zamówienia' },
          { ikona: 'osoby', wartosc: String(sp.klienci), opis: 'Klienci' },
          { ikona: 'legit', wartosc: String(lc), opis: 'Legitki' },
        ]
      : [],
  });
  // te same liczby tekstem: opis grafiki dla osób, które jej nie widzą, a bez biblioteki do rysowania – zwykłe wiersze
  const liczby = [
    sp.n ? ['Przyjęta Kasa', ui.zl(sp.gr), 'pieniadze'] : null,
    sp.n ? ['Zamówienia', sp.n, 'koszyk'] : null,
    lc ? ['Legitki', lc, 'legit'] : null,
    oc ? ['Ocena', `${naPiec(oc.srednia)} (${opinii(oc.n)})`, 'gwiazda'] : null,
  ].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.linia(e('osoba'), ui.fill(TX.since, { user: `<@${userId}>`, when: ui.ts(s.since, 'D') })),
      sp.n ? null : ui.linia(e('ogien'), TX.fresh),
      grafika ? { image: ui.obrazek(grafika, 'sprzedawca', `${kim.nick}: ${liczby.map(([a, b]) => `${a} ${b}`).join(', ') || 'jeszcze bez zamówień'}`) } : liczby.length ? liczby.map(([a, b, ikona]) => ui.row(a, ui.code(b), e(ikona))).join('\n') : null,
    ],
    rows: [ui.buttons(oc ? ui.button(`kd:op:${userId}`, TX.reviews, e('opinie')) : null, lc ? ui.button(`kd:lc:${userId}`, TX.lcs, e('legit')) : null, powrot())],
    ephemeral: true,
  });
}

// opinie i legitki tej osoby: krótka lista i powrót na kartę
const lista = (tytul, userId, blocks) => ui.panel({ title: tytul, blocks: [ui.linia(e('osoba'), `<@${userId}>`), ...blocks], rows: [ui.buttons(ui.button(`kd:karta:${userId}`, TX.card, e('osoba')), powrot())], ephemeral: true, footer: TX.title });
async function opinie(guild, userId) {
  if (!(await osoba(guild, userId))) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [oc, ostatnie] = await Promise.all([oceny(moje), Review.find(moje).sort({ createdAt: -1 }).limit(K.lastReviews).lean()]);
  if (!oc) return karta(guild, userId); // ostatnia opinia zniknęła w międzyczasie
  const tresc = (x) => ui.clean(x).replace(/[*_~|`]/g, '').replace(/\s+/g, ' ').trim(); // w jednej linii i bez cudzych pogrubień
  const gwiazdki = (r) => ui.stars(Math.round((r.quality + r.time + r.process) / 3));
  return lista(TX.reviews, userId, [
    ui.row('Oceny', [`Jakość ${oc.quality.toFixed(1)}`, `Czas ${oc.time.toFixed(1)}`, `Przebieg ${oc.process.toFixed(1)}`].map(ui.code).join(' '), e('gwiazda')),
    'sep',
    ui.numery('Ostatnie Opinie', ostatnie.map((r) => `${ui.code(gwiazdki(r.ratings))} ${ui.tnij(tresc(r.text), 90)}`)),
  ]);
}
async function legitki(guild, userId) {
  if (!(await osoba(guild, userId))) return ui.notice(TX.gone, 'err');
  const ostatnie = await LegitCheck.find({ guildId: guild.id, sellerId: userId }).sort({ createdAt: -1 }).limit(K.lastLc).lean();
  if (!ostatnie.length) return karta(guild, userId);
  return lista(TX.lcs, userId, ['sep', ui.numery('Ostatnio Kupione', ostatnie.map((x) => `${ui.tnij(ui.clean(x.product), 60)} . ${ui.zl(x.amountGr)} . ${ui.ts(x.createdAt)}`))]);
}

// z panelu: nowa prywatna wiadomość • w środku: ta sama wiadomość się podmienia
const W_SRODKU = { wroc: (i) => wybor(i.guild), os: (i) => karta(i.guild, i.values[0]), karta: (i, id) => karta(i.guild, id), op: (i, id) => opinie(i.guild, id), lc: (i, id) => legitki(i.guild, id) };
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'lista') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await wybor(i.guild)));
  }
  if (!W_SRODKU[akcja]) return null;
  await i.deferUpdate();
  return i.editReply(ui.forSwap(await W_SRODKU[akcja](i, id)));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
