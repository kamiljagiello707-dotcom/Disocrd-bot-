// 🎮 TanieGierki︲DZIENNE STATYSTYKI (1:1 jak BearShop): kto dziś wszedł / wyszedł, zamówienia z dnia, skuteczność
// i ile wydaliście – panel sam odświeża się co config.dailyStatsEveryMin min (liczone od godziny, nie od startu bota).
// Wejścia i wyjścia lecą na żywo do bazy (DailyStat), więc po restarcie nic nie ginie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { DailyStat, Ticket } = require('../db/models');

const CO_MS = Math.max(1, config.dailyStatsEveryMin || 5) * 60 * 1000;
const ostatnio = new Map(); // guildId → kiedy ostatnio odświeżony (po restarcie odświeży się od razu)
// następne odświeżenie = najbliższa „okrągła” pełna wielokrotność okresu (np. 12:05, 12:10…)
const nastepne = (ms = Date.now()) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;

async function statyDzisiaj(guildId) {
  const od = ui.poczatekDnia();
  const d = await DailyStat.findOne({ guildId, day: ui.dzien() }).lean();
  const otwarte = await Ticket.countDocuments({ guildId, type: 'zakup', createdAt: { $gte: od } });
  const [z] = await Ticket.aggregate([{ $match: { guildId, type: 'zakup', realizedAt: { $gte: od } } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$priceGr' } } }]);
  return { joins: d?.joins || 0, leaves: d?.leaves || 0, otwarte, zrealizowane: z?.n || 0, gr: z?.gr || 0 };
}

async function panelDziennychStatystyk(guild) {
  const s = await statyDzisiaj(guild.id);
  const bilans = s.joins - s.leaves;
  const skutecznosc = s.otwarte ? Math.min(100, Math.round((s.zrealizowane / s.otwarte) * 100)) : 0;
  const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
  const teraz = Date.now();
  return ui.panel({
    title: 'Dzienne Statystyki',
    blocks: [
      ui.li(`**Statystyki z dnia:** ${ui.code(ui.dzienPL())}`),
      'sep',
      [
        ui.li(`**Dołączyło dzisiaj:** ${ui.code(osob(s.joins))}`),
        ui.li(`**Wyszło dzisiaj:** ${ui.code(osob(s.leaves))}`),
        ui.li(`**Bilans dnia:** ${ui.code(`${bilans > 0 ? '+' : ''}${bilans}`)}`),
        ui.li(`**Graczy na serwerze:** ${ui.code(osob(guild.memberCount || 0))}`),
      ].join('\n'),
      'sep',
      [
        ui.li(`**Otwarte zamówienia:** ${ui.code(s.otwarte)}`),
        ui.li(`**Zrealizowane zamówienia:** ${ui.code(s.zrealizowane)}`),
        ui.li(`**Skuteczność:** ${ui.code(`${skutecznosc}%`)}`),
        ui.li(`**Wydaliście u nas dzisiaj:** ${ui.code(ui.zl(s.gr))}`),
      ].join('\n'),
      'sep',
      [ui.cta(`Ostatnia aktualizacja ${ui.ts(teraz / 1000)}`, ui.e('refresh')), ui.cta(`Następna aktualizacja ${ui.ts(nastepne(teraz) / 1000)}`, ui.e('time'))].join('\n'),
    ],
    banner: 'statystyki',
    footer: 'Dzienne Statystyki',
  });
}
registry.register('dailyStats', panelDziennychStatystyk);

// co minutę: czy minął kolejny okres → odśwież panel
async function tick(guild) {
  const teraz = Date.now();
  const ost = ostatnio.get(guild.id) || 0;
  if (ost && nastepne(ost) > teraz) return;
  ostatnio.set(guild.id, teraz);
  await registry.refresh(guild, 'dailyStats');
}

const licz = (pole) => async (member) => {
  if (member.user?.bot) return;
  await DailyStat.updateOne({ guildId: member.guild.id, day: ui.dzien() }, { $inc: { [pole]: 1 } }, { upsert: true });
};

module.exports = { name: 'dzienne statystyki', tick, events: { guildMemberAdd: licz('joins'), guildMemberRemove: licz('leaves') }, statyDzisiaj };
