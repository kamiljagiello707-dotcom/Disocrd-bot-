// 🍊 OrangeStore︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → karta: co sprzedaje, kasa przyjęta, zrealizowane,
// klienci, czas realizacji, oceny z opinii i ostatnie legitki. Zarobku sprzedawcy tu nie ma – widzi go tylko zarząd.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna. To, co sprzedaje, każdy ustawia w Panelu Sprzedawcy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { zakonczone } = require('./client.js');
const { Sale, LegitCheck, Review, Ticket } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const K = config.kadra;

registry.register('kadra', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'kadra')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoby')))], banner: 'kadra', footer: TX.title }));

async function wybor(guild) {
  const osoby = [];
  for (const s of await sellers.aktywni(guild.id)) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (m) osoby.push({ label: sellers.czysty(m.displayName), description: umie(s).map((x) => x.label).join(', '), value: m.id, emoji: e('osoba') });
  }
  if (!osoby.length) return ui.notice(config.texts.settlements.empty, 'info');
  return ui.panel({ title: TX.title, blocks: [ui.quote(TX.pick, e('osoby'))], rows: [ui.select('kd:os', TX.placeholder, osoby)], ephemeral: true });
}
const umie = (s) => K.skills.filter((x) => s.skills?.includes(x.id));

// sprzedaż (po zwrocie zamówienie wypada), średni czas od otwarcia ticketa do wydania i średnia z 3 ocen
const DNI_30 = 30 * 24 * 60 * 60 * 1000;
async function liczby(guildId, sellerId) {
  const moje = { guildId, sellerId };
  const od = new Date(Date.now() - DNI_30);
  const [[s], klienci, [czas], [o], legitki] = await Promise.all([
    Sale.aggregate([
      { $match: moje },
      { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' }, ost: { $max: '$createdAt' }, gr30: { $sum: { $cond: [{ $gte: ['$createdAt', od] }, '$amountGr', 0] } }, n30: { $sum: { $cond: [{ $gte: ['$createdAt', od] }, 1, 0] } } } },
    ]),
    Sale.distinct('clientId', moje),
    Ticket.aggregate([{ $match: zakonczone(guildId, { realizedBy: sellerId }) }, { $group: { _id: null, ms: { $avg: { $subtract: ['$realizedAt', '$createdAt'] } } } }]),
    Review.aggregate([{ $match: moje }, { $group: { _id: null, n: { $sum: 1 }, sr: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]),
    LegitCheck.countDocuments(moje),
  ]);
  return { n: 0, gr: 0, ...s, klienci: klienci.filter(Boolean).length, ms: czas?.ms || 0, opinie: o?.n || 0, ocena: o?.sr || 0, legitki };
}

async function karta(guild, userId) {
  const s = await sellers.aktywny(guild.id, userId);
  const member = s && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [d, ostatnie] = await Promise.all([liczby(guild.id, userId), LegitCheck.find(moje).sort({ createdAt: -1 }).limit(K.lastLc).lean()]);
  const skille = umie(s);
  return ui.panel({
    title: TX.title,
    blocks: [
      {
        text: [
          ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
          skille.length ? ui.row('Sprzedaje', skille.map((x) => ui.code(x.label)).join(' '), e('metka')) : null,
          s.since ? ui.row('W Ekipie Od', ui.ts(s.since, 'D'), e('kalendarz')) : null,
          d.opinie ? ui.row('Ocena', `${ui.code(ui.stars(Math.round(d.ocena)))} ${ui.code(`${d.ocena.toFixed(1)}/5`)}`, e('gwiazda')) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      'sep',
      [
        ui.row('Kasa Przyjęta', ui.code(ui.zl(d.gr)), e('pieniadze')),
        ui.row('Zrealizowane', ui.code(ui.odm(d.n, 'zamówienie', 'zamówienia', 'zamówień')), e('koszyk')),
        d.n ? ui.row('Ostatnie 30 Dni', `${ui.code(ui.zl(d.gr30))} ${ui.code(ui.odm(d.n30, 'zamówienie', 'zamówienia', 'zamówień'))}`, e('statystyki')) : null,
        d.n ? ui.row('Największe Zamówienie', ui.code(ui.zl(d.max)), e('topka')) : null,
        d.klienci ? ui.row('Obsłużeni Klienci', ui.code(d.klienci), e('osoby')) : null,
        d.ms ? ui.row('Średni Czas Realizacji', ui.code(ui.trwanie(d.ms)), e('zegar')) : null,
        ui.row('Legitki', ui.code(d.legitki), e('legit')),
        d.opinie ? ui.row('Opinie', ui.code(d.opinie), e('opinie')) : null,
        d.n ? ui.row('Ostatnia Sprzedaż', ui.ts(d.ost), e('pudelko')) : null,
      ].filter(Boolean).join('\n'),
      ...(ostatnie.length ? ['sep', ui.numery('Ostatnie Legitki', ostatnie.map((x) => `${ui.tnij(ui.clean(x.product), 80)} . ${ui.zl(x.amountGr)} . ${ui.ts(x.createdAt)}`))] : []),
    ],
    ephemeral: true,
  });
}

async function handle(i) {
  const widok = i.customId === 'kd:lista' ? () => wybor(i.guild) : i.customId === 'kd:os' ? () => karta(i.guild, i.values[0]) : null;
  if (!widok) return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await widok()));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
