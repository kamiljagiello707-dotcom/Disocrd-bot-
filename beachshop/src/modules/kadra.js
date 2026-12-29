// 🌴 BeachShop︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → karta: ile legitek, ile kaski przyjęte i ile zamówień,
// po prawej avatar, a pod kreską ostatnie legitki. Opinie siedzą pod przyciskiem. Wszystko dzieje się w jednej wiadomości.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna. To, co sprzedaje, każdy ustawia w Panelu Sprzedawcy.
// Zarobku sprzedawcy tu nie ma – widzi go tylko zarząd (modules/zarobki.js). Zwrócone zamówienia same wypadają z liczb.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const liczby = require('../services/liczby.js');
const { Sale, LegitCheck, Review } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const K = config.kadra;

registry.register('kadra', async (guild) => {
  const [lista, n, naj] = await Promise.all([sellers.aktywni(guild.id), Sale.countDocuments({ guildId: guild.id }), liczby.sprzedawcaMiesiaca(guild.id)]);
  const wiersze = [
    lista.length ? ui.row('Sprzedawcy', ui.code(ui.odm(lista.length, 'osoba', 'osoby', 'osób')), e('osoby')) : null,
    n ? ui.row('Zrealizowane Razem', ui.code(zamowien(n)), e('koszyk')) : null,
    naj ? ui.row('Sprzedawca Miesiąca', `<@${naj._id}>`, e('korona')) : null,
  ];
  return ui.panel({ title: TX.title, blocks: ui.uklad(TX, 'kadra', { tytul: TX.info, wiersze }), rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoby')))], banner: 'kadra', footer: TX.title });
});

// ───────────── DANE ─────────────
const umie = (s) => K.skills.filter((x) => s.skills?.includes(x.id));
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');
const legitek = (n) => ui.odm(n, 'legitka', 'legitki', 'legitek');
const opinii = (n) => ui.odm(n, 'opinia', 'opinie', 'opinii');
async function sprzedaz(moje) {
  const [s] = await Sale.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0 };
}
async function oceny(moje) {
  const [o] = await Review.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, srednia: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]);
  return o || null;
}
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

// prywatna wiadomość nikogo nie pinguje, a z tym telefon pokazuje nick zamiast „@nieznany-użytkownik”
const widac = (...osoby) => ({ users: osoby });
// kto to i liczby z avatarem po prawej
const wizytowka = (member, wiersze) => ({ text: [ui.row('Sprzedawca', `<@${member.id}>`), ...wiersze].filter(Boolean).join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) });
async function karta(guild, userId) {
  const kto = await osoba(guild, userId);
  if (!kto) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [sp, ile, ostatnie, oc] = await Promise.all([sprzedaz(moje), LegitCheck.countDocuments(moje), LegitCheck.find(moje).sort({ createdAt: -1 }).limit(K.lastLc).lean(), Review.exists(moje)]);
  return ui.panel({
    title: TX.title,
    blocks: [
      wizytowka(kto.member, [
        ile ? ui.row('Ilość Legitek', ui.code(legitek(ile))) : null,
        sp.n ? ui.row('Przyjęta Kasa', ui.code(ui.zl(sp.gr))) : null,
        sp.n ? ui.row('Zrealizowane', ui.code(zamowien(sp.n))) : ui.li(TX.fresh),
      ]),
      ...(ostatnie.length ? ['sep', ui.numery('Ostatnie Legitki', ostatnie.map((x) => `+rep <@${userId}> ${ui.pozycja(x.qty, x.product, x.amountGr, x.method)}`))] : []),
    ],
    rows: [ui.buttons(oc ? ui.button(`kd:op:${userId}`, TX.reviews, e('opinie')) : null, powrot())],
    ephemeral: true,
    mentions: widac(userId),
  });
}

// ostatnie opinie o tej osobie i średnia ze wszystkich
async function opinie(guild, userId) {
  const kto = await osoba(guild, userId);
  if (!kto) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [oc, lista] = await Promise.all([oceny(moje), Review.find(moje).sort({ createdAt: -1 }).limit(K.lastReviews).lean()]);
  if (!oc) return karta(guild, userId); // ostatnia opinia zniknęła w międzyczasie
  const tresc = (x) => ui.clean(x).replace(/[*_~|`]/g, '').replace(/\s+/g, ' ').trim(); // w jednej linii i bez cudzych pogrubień
  const gwiazdki = (r) => ui.stars(Math.round((r.quality + r.time + r.process) / 3));
  return ui.panel({
    title: TX.reviews,
    blocks: [
      wizytowka(kto.member, [ui.row('Ilość Opinii', ui.code(opinii(oc.n))), ui.row('Średnia Ocena', ui.code(`${oc.srednia.toFixed(1)}/5`))]),
      'sep',
      ui.numery('Ostatnie Opinie', lista.map((r) => `${ui.code(gwiazdki(r.ratings))} ${ui.tnij(tresc(r.text), 90)}`)),
    ],
    rows: [ui.buttons(ui.button(`kd:karta:${userId}`, TX.card, e('osoba')), powrot())],
    ephemeral: true,
    footer: TX.title,
    mentions: widac(userId),
  });
}

// z panelu: nowa prywatna wiadomość • w środku: ta sama wiadomość się podmienia
const W_SRODKU = { wroc: (i) => wybor(i.guild), os: (i) => karta(i.guild, i.values[0]), karta: (i, id) => karta(i.guild, id), op: (i, id) => opinie(i.guild, id) };
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'lista') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await wybor(i.guild)));
  }
  if (!W_SRODKU[akcja]) return null;
  await i.deferUpdate();
  return i.editReply(ui.forEdit(await W_SRODKU[akcja](i, id)));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
