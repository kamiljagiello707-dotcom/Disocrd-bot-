// 🛡️ SecurityMm™︲RAPORTY (#raporty): co noc podsumowanie wczoraj, a w wybrany dzień (config.daily.weekDay) całego tygodnia.
// Data ostatniego raportu siedzi w bazie: restart niczego nie dubluje, a raport, który wypadł przy wyłączonym bocie, leci zaraz po starcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const T = require('../services/transakcje.js');
const daily = require('./daily.js');
const { Deal, LegitCheck, Daily, Guild } = require('../db/models');

const { e } = ui;
const D = config.daily;
const zl = (gr) => ui.code(ui.zl(gr));

// liczby za wybrany czas → wiersze (zero = wiersza nie ma, zostają same zrealizowane tickety)
async function wiersze(guildId, od, doKiedy) {
  const czas = { $gte: od, $lt: doKiedy };
  const [z, lc, spory, zwroty, [top]] = await Promise.all([
    T.zrealizowane(guildId, od, doKiedy),
    LegitCheck.countDocuments({ guildId, createdAt: czas }),
    Deal.countDocuments({ guildId, doneAt: czas, decidedBy: { $ne: null } }),
    Deal.countDocuments({ guildId, stage: 'refunded', doneAt: czas }),
    Deal.aggregate([{ $match: { guildId, stage: 'done', doneAt: czas, mmId: { $ne: null } } }, { $group: { _id: '$mmId', gr: { $sum: '$amountGr' }, ile: { $sum: 1 } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 1 }]),
  ]);
  return [
    ui.row('Zrealizowane Tickety', ui.code(z.ile), e('tak')),
    z.kwotaGr ? ui.row('Wydana Kaska', zl(z.kwotaGr), e('wyplata')) : null,
    z.feeGr ? ui.row('Prowizje', zl(z.feeGr), e('procent')) : null,
    lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
    zwroty ? ui.row('Zwroty', ui.code(zwroty), e('zwrot')) : null,
    spory ? ui.row('Rozstrzygnięte Spory', ui.code(spory), e('waga')) : null,
    top ? ui.row('Najlepszy Middleman', `<@${top._id}> ${ui.code(ui.odm(top.ile, 'transakcja', 'transakcje', 'transakcji'))}`, e('korona')) : null,
  ].filter(Boolean);
}
async function wyslij(guild, title, linie) {
  const id = ids.channelId(guild.id, 'reports');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.panel({ title, blocks: [linie.filter(Boolean).join('\n')], banner: 'raport' })).catch((err) => console.error('⚠️ Raport:', err.message));
}
// wczorajszy wynik jest najlepszy w historii → wiersze „Nowy Rekord” (pierwszy dzień serwera to jeszcze nie rekord)
async function rekordy(guildId, day) {
  const [lc, kwota] = await Promise.all([daily.rekord(guildId, 'lc'), daily.rekord(guildId, 'amountGr')]);
  const bylWczesniej = async (pole) => Boolean(await Daily.exists({ guildId, day: { $lt: day }, [pole]: { $gt: 0 } }));
  return [
    lc?.day === day && (await bylWczesniej('lc')) ? ui.row('Nowy Rekord LC', ui.code(lc.lc), e('topka')) : null,
    kwota?.day === day && (await bylWczesniej('amountGr')) ? ui.row('Nowy Rekord Kaski', zl(kwota.amountGr), e('medal')) : null,
  ];
}

const minutaDnia = () => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const v = (t) => Number(p.find((x) => x.type === t).value);
  return v('hour') * 60 + v('minute');
};
const poczatek = (d) => ui.poczatekDnia(ui.naDate(d));
async function tick(guild) {
  const dzis = ui.dzien();
  if (minutaDnia() < D.hour * 60 + D.minute) return;
  const g = await Guild.findOne({ guildId: guild.id }, { dailySent: 1, weeklySent: 1 }).lean();
  if (!g) return;
  // rezerwacja daty w bazie przed wysłaniem → raport leci raz; pierwszy start tylko zapisuje datę (tamtych dni bot nie widział)
  if (g.dailySent !== dzis && (await Guild.updateOne({ guildId: guild.id, dailySent: g.dailySent || '' }, { dailySent: dzis })).modifiedCount && g.dailySent) {
    const wczoraj = ui.plusDni(dzis, -1);
    await daily.odswiez(guild); // zamyka wczorajszy dzień – rekordy liczą się z ostatecznych liczb
    await wyslij(guild, 'Raport Dnia', [ui.row('Dzień', ui.code(ui.dataTxt(ui.naDate(wczoraj))), e('kalendarz')), ...(await wiersze(guild.id, poczatek(wczoraj), poczatek(dzis))), ...(await rekordy(guild.id, wczoraj))]);
  }
  // ostatni „dzień tygodnia” (np. poniedziałek) – dzisiaj albo wcześniej
  const start = ui.plusDni(dzis, -((ui.naDate(dzis).getUTCDay() - D.weekDay + 7) % 7));
  if (g.weeklySent !== start && (await Guild.updateOne({ guildId: guild.id, weeklySent: g.weeklySent || '' }, { weeklySent: start })).modifiedCount && g.weeklySent) {
    const od = ui.plusDni(start, -7);
    await wyslij(guild, 'Raport Tygodnia', [ui.row('Tydzień', ui.code(`${ui.dataTxt(ui.naDate(od))} - ${ui.dataTxt(ui.naDate(ui.plusDni(start, -1)))}`), e('kalendarz')), ...(await wiersze(guild.id, poczatek(od), poczatek(start)))]);
  }
}

module.exports = { name: 'raporty', tick, wiersze };
