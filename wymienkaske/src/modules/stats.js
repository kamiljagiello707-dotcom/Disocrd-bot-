// 🌊 Wymień Kaskę︲DZIENNE LC (#dzienne-lc): legitki i wymieniona kwota z dzisiaj + rekordy. Panel i liczniki na górze serwera odświeżają się same
// co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…), więc po restarcie nic się nie przesuwa. O północy dzień liczy się od nowa.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { rekord, statyDnia, lcTxt } = require('./lc.js');
const liczniki = require('../services/liczniki.js');
const { Sale } = require('../db/models');

const { e } = ui;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;

// ───────────── PANEL ─────────────
// ile klienci wymienili danego dnia i w najlepszym dniu → { dzis: gr, naj: { gr, day } | null } (obie liczby z tych samych wymian)
async function kwoty(guildId, dzis) {
  const dni = [{ $match: { guildId } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: config.timezone } }, gr: { $sum: '$amountGr' } } }];
  const [[d], [naj]] = await Promise.all([Sale.aggregate([...dni, { $match: { _id: dzis } }]), Sale.aggregate([...dni, { $sort: { gr: -1, _id: 1 } }, { $limit: 1 }])]);
  return { dzis: d?.gr || 0, naj: naj ? { gr: naj.gr, day: naj._id } : null };
}
registry.register('dailyStats', async (guild) => {
  const tx = config.texts.dailyStats;
  const dzis = ui.dzien();
  const [s, naj, kwota] = await Promise.all([statyDnia(guild.id, dzis), rekord(guild.id), kwoty(guild.id, dzis)]);
  const zDnia = (day) => `*(z ${ui.dataTxt(ui.naDate(day))})*`;
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.row('Data', ui.code(ui.dataTxt(ui.naDate(dzis))), e('kalendarz')),
        ui.row('Łącznie __wystawiono__', ui.code(lcTxt(s.n)), e('legit')),
        ui.row('Łączna wartość __wymian__', ui.code(ui.zl(kwota.dzis)), e('pieniadze')),
      ].join('\n'),
      naj || kwota.naj
        ? [
            naj ? ui.row('Rekord __dzienny__ LC', `${ui.code(lcTxt(naj.n))} ${zDnia(naj.day)}`, e('medal')) : null,
            kwota.naj ? ui.row('Rekord __kaski__', `${ui.code(ui.zl(kwota.naj.gr))} ${zDnia(kwota.naj.day)}`, e('topka')) : null,
          ].filter(Boolean).join('\n')
        : null,
      ui.cta(tx.thanks, e('serce')),
    ],
    banner: 'dzienne',
    footer: tx.title,
  });
});

// ───────────── odświeżanie ─────────────
const ostatnio = new Map(); // guildId → kiedy ostatnio odświeżone (po restarcie od razu)
async function tick(guild) {
  const teraz = Date.now();
  const ost = ostatnio.get(guild.id);
  if (ost && nastepne(ost) > teraz) return;
  ostatnio.set(guild.id, teraz);
  await registry.refresh(guild, 'dailyStats');
  await liczniki.odswiez(guild);
}

module.exports = { name: 'dzienne lc', tick };
