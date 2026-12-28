// 🍊 OrangeStore︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → karta: ile kaski przyjęte, ile zamówień zrealizowanych,
// ilu klientów, legitki i średnia ocena, pod spodem ostatnie legitki, a pod przyciskiem opinie. Wszystko dzieje się w jednej wiadomości.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna. To, co sprzedaje, każdy ustawia w Panelu Sprzedawcy.
// Zarobku sprzedawcy tu nie ma – widzi go tylko zarząd (modules/zarobki.js). Zwrócone zamówienia same wypadają z liczb.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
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
  const [s] = await Sale.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' }, klienci: { $addToSet: '$clientId' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0, max: s?.max || 0, klienci: (s?.klienci || []).filter(Boolean).length };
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
  const [sp, ile, ostatnie, oc] = await Promise.all([sprzedaz(moje), LegitCheck.countDocuments(moje), LegitCheck.find(moje).sort({ createdAt: -1 }).limit(K.lastLc).lean(), oceny(moje)]);
  const skille = umie(s);
  const liczby = [
    sp.n ? ui.row('Przyjęta Kasa', ui.code(ui.zl(sp.gr)), e('pieniadze')) : null,
    sp.n ? ui.row('Zrealizowane Zamówienia', ui.code(sp.n), e('koszyk')) : null,
    sp.n > 1 ? ui.row('Największe Zamówienie', ui.code(ui.zl(sp.max)), e('topka')) : null,
    sp.klienci ? ui.row('Klienci', ui.code(sp.klienci), e('osoby')) : null,
    ile ? ui.row('Legitki', ui.code(ile), e('legit')) : null,
    oc ? ui.row('Średnia Ocena', ui.code(`${naPiec(oc.srednia)} (${opinii(oc.n)})`), e('gwiazda')) : null,
  ].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: [
      {
        text: [
          ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
          ui.row('W Ekipie Od', ui.ts(s.since, 'D'), e('kalendarz')),
          skille.length ? ui.row('Sprzedaje', skille.map((x) => ui.code(x.label)).join(' '), e('metka')) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      'sep',
      liczby.length ? liczby.join('\n') : ui.quote(TX.fresh, e('ogien')),
      ...(ostatnie.length ? ['sep', ui.numery('Ostatnie Legitki', ostatnie.map((x) => `${ui.tnij(ui.clean(x.product), 80)} . ${ui.zl(x.amountGr)} . ${ui.ts(x.createdAt)}`))] : []),
    ],
    rows: [ui.buttons(oc ? ui.button(`kd:op:${userId}`, TX.reviews, e('opinie')) : null, powrot())],
    ephemeral: true,
  });
}

// ostatnie opinie o tej osobie i średnia z każdej oceny
async function opinie(guild, userId) {
  if (!(await osoba(guild, userId))) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [oc, lista] = await Promise.all([oceny(moje), Review.find(moje).sort({ createdAt: -1 }).limit(K.lastReviews).lean()]);
  if (!oc) return karta(guild, userId); // ostatnia opinia zniknęła w międzyczasie
  const tresc = (x) => ui.clean(x).replace(/[*_~|`]/g, '').replace(/\s+/g, ' ').trim(); // w jednej linii i bez cudzych pogrubień
  const gwiazdki = (r) => ui.stars(Math.round((r.quality + r.time + r.process) / 3));
  return ui.panel({
    title: TX.reviews,
    blocks: [
      [
        ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
        ui.row('Jakość Produktów', ui.code(naPiec(oc.quality)), e('gwiazda')),
        ui.row('Czas Realizacji', ui.code(naPiec(oc.time)), e('zegar')),
        ui.row('Przebieg Transakcji', ui.code(naPiec(oc.process)), e('koszyk')),
      ].join('\n'),
      'sep',
      ui.numery('Ostatnie Opinie', lista.map((r) => `${ui.code(gwiazdki(r.ratings))} ${ui.tnij(tresc(r.text), 120)} . ${ui.ts(r.createdAt)}`)),
    ],
    rows: [ui.buttons(ui.button(`kd:karta:${userId}`, TX.card, e('osoba')), powrot())],
    ephemeral: true,
    footer: TX.title,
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
