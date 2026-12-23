// 💧 Anatrade™︲RAPORTY (#raporty): co noc podsumowanie wczoraj, a w wybrany dzień (config.daily.weekDay) całego tygodnia.
// Data ostatniego raportu siedzi w bazie: restart niczego nie dubluje, a raport, który wypadł przy wyłączonym bocie, leci zaraz po starcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const kasa = require('../services/kasa.js');
const { ZAKUPY } = require('./tickets.js');
const { lcTxt } = require('./lc.js');
const { Ticket, LegitCheck, Review, Sale, Guild } = require('../db/models');

const { e } = ui;
const D = config.daily;

// liczby za wybrany czas → wiersze (zero = wiersza nie ma, zostają same zamówienia)
async function wiersze(guildId, od, doKiedy) {
  const czas = { $gte: od, $lt: doKiedy };
  const [[z], [skup], lc, opinie, [top]] = await Promise.all([
    Ticket.aggregate([{ $match: { guildId, type: { $in: ZAKUPY }, realizedAt: czas, refundedAt: null } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$priceGr' }, kasa: { $sum: '$order.kasa' } } }]),
    Ticket.aggregate([{ $match: { guildId, type: 'skup', realizedAt: czas } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$offerGr' } } }]),
    LegitCheck.countDocuments({ guildId, createdAt: czas, ...LegitCheck.LICZY }),
    Review.countDocuments({ guildId, createdAt: czas }),
    Sale.aggregate([{ $match: { guildId, createdAt: czas } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 1 }]),
  ]);
  return [
    ui.row('Zamówienia', ui.code(z?.n || 0), e('koszyk')),
    z?.gr ? ui.row('Obrót', ui.code(ui.zl(z.gr)), e('pieniadze')) : null,
    z?.kasa ? ui.row('Wydana Kaska', ui.code(kasa.pelna(z.kasa)), e('worek')) : null,
    skup?.n ? ui.row('Skup Itemów', `${ui.code(skup.n)} za ${ui.code(ui.zl(skup.gr))}`, e('paczka')) : null,
    lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
    opinie ? ui.row('Opinie', ui.code(opinie), e('opinie')) : null,
    top?.gr ? ui.row('Najlepszy Sprzedawca', `<@${top._id}> ${ui.code(ui.zl(top.gr))}`, e('korona')) : null,
  ].filter(Boolean);
}
async function wyslij(guild, title, linie) {
  // przed /setup z nowymi kanałami raport leci tam, gdzie dotąd
  const id = ids.channelId(guild.id, 'reports') || ids.channelId(guild.id, 'logLc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.panel({ title, blocks: [linie.filter(Boolean).join('\n')], banner: 'report', footer: 'Raporty' })).catch((err) => console.error('⚠️ Raport:', err.message));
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
  const g = await Guild.findOne({ guildId: guild.id }, { dailySent: 1, weeklySent: 1, records: 1 }).lean();
  if (!g) return;
  // rezerwacja daty w bazie przed wysłaniem → raport leci raz; pierwszy start tylko zapisuje datę (tamtych dni bot nie widział)
  if (g.dailySent !== dzis && (await Guild.updateOne({ guildId: guild.id, dailySent: g.dailySent || '' }, { dailySent: dzis })).modifiedCount && g.dailySent) {
    const wczoraj = ui.plusDni(dzis, -1);
    const rek = g.records?.lc;
    await wyslij(guild, 'Raport Dnia', [ui.row('Dzień', ui.code(ui.dataTxt(ui.naDate(wczoraj))), e('kalendarz')), ...(await wiersze(guild.id, poczatek(wczoraj), poczatek(dzis))), rek?.day === wczoraj && rek.count >= 3 ? ui.row('Nowy Rekord', ui.code(lcTxt(rek.count)), e('medal')) : null]);
  }
  // ostatni „dzień tygodnia” (np. poniedziałek) – dzisiaj albo wcześniej
  const start = ui.plusDni(dzis, -((ui.naDate(dzis).getUTCDay() - D.weekDay + 7) % 7));
  if (g.weeklySent !== start && (await Guild.updateOne({ guildId: guild.id, weeklySent: g.weeklySent || '' }, { weeklySent: start })).modifiedCount && g.weeklySent) {
    const od = ui.plusDni(start, -7);
    await wyslij(guild, 'Raport Tygodnia', [ui.row('Tydzień', ui.code(`${ui.dataTxt(ui.naDate(od))} - ${ui.dataTxt(ui.naDate(ui.plusDni(start, -1)))}`), e('kalendarz')), ...(await wiersze(guild.id, poczatek(od), poczatek(start)))]);
  }
}

module.exports = { name: 'raporty', tick, wiersze };
