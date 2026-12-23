// 💧 Anatrade™︲STATYSTYKI (#statystyki i /statystyki): żywe liczby całego sklepu. Panel odświeża się sam co 10 min, gdy coś się zmieniło.
// Wiersz pojawia się dopiero, gdy jest co pokazać (na nowym serwerze nie wiszą zera).
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const { zakonczone } = require('./client.js');
const { Ticket, LegitCheck, Review } = require('../db/models');

const { e } = ui;
async function wiersze(guild) {
  const guildId = guild.id;
  const [[z], lc, [op]] = await Promise.all([
    Ticket.aggregate([{ $match: zakonczone(guildId) }, { $group: { _id: null, n: { $sum: 1 }, kasa: { $sum: '$order.kasa' }, osoby: { $addToSet: '$userId' } } }]),
    LegitCheck.countDocuments({ guildId, ...LegitCheck.LICZY }),
    Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, a: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]),
  ]);
  return [
    z?.kasa ? ui.row('Wydana Kaska', ui.code(kasa.krotka(z.kasa)), e('worek')) : null,
    z?.n ? ui.row('Zrealizowane Zamówienia', ui.code(z.n), e('koszyk')) : null,
    z?.n ? ui.row('Zadowoleni Klienci', ui.code(z.osoby.length), e('serce')) : null,
    lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
    op ? ui.row('Średnia Ocena', `${ui.code(ui.stars(Math.round(op.a)))} ${ui.code(`${op.a.toFixed(1)}/5`)}`, e('opinie')) : null,
    ui.row('Osoby Na Serwerze', ui.code(guild.memberCount), e('osoby')),
  ].filter(Boolean);
}
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  return ui.staly({ title: tx.title, blocks: [{ text: ui.zaczepka(tx, 'statystyki', ...(await wiersze(guild))), thumbnail: guild.iconURL?.({ size: 256 }) || undefined }], banner: 'stats', footer: 'Statystyki' });
});
// to samo prywatnie (/statystyki)
const widok = async (guild) => ui.panel({ title: 'Statystyki', blocks: [{ text: (await wiersze(guild)).join('\n'), thumbnail: guild.iconURL?.({ size: 256 }) || undefined }], ephemeral: true });

const ostatnio = new Map(); // guildId → { at, tresc }
async function tick(guild) {
  const o = ostatnio.get(guild.id) || { at: 0, tresc: '' };
  if (Date.now() - o.at < 10 * 60 * 1000) return;
  const tresc = (await wiersze(guild)).join('\n');
  ostatnio.set(guild.id, { at: Date.now(), tresc });
  if (tresc !== o.tresc) await registry.refresh(guild, 'stats');
}

module.exports = { name: 'statystyki', tick, widok };
