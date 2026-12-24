// 🛡️ SecurityMm™︲DZIENNE STATYSTYKI: jedna karta na każdy dzień na #dzienne-statystyki (kto wszedł i wyszedł, tickety, wydana kaska, rekordy).
// Karta odświeża się sama co config.daily.refreshMin i od razu po każdej transakcji. O północy dostaje ostateczne liczby, a na kanale pojawia się nowa.
// Transakcje i legit checki liczone są zawsze z bazy, więc po restarcie wszystko się zgadza.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const T = require('../services/transakcje.js');
const { stylizuj } = require('../style/symbols.js');
const { Daily, Deal, LegitCheck } = require('../db/models');

const { e } = ui;
const TX = config.texts.daily;
const CO_ILE = config.daily.refreshMin * 60 * 1000;
const osob = (n) => ui.code(ui.odm(n, 'osoba', 'osoby', 'osób'));
const ticketow = (n) => ui.code(ui.odm(n, 'ticket', 'tickety', 'ticketów'));
const lcTxt = (n) => ui.code(stylizuj(ui.odm(n, 'Legit Check', 'Legit Checki', 'Legit Checków')));
const wiersz = (ikona, klucz, v) => ui.li(ui.fill(TX[klucz], { v }), e(ikona));

// ───────────── liczby z jednego dnia ─────────────
async function liczby(guildId, day) {
  const od = ui.poczatekDnia(ui.naDate(day));
  const doKiedy = ui.poczatekDnia(ui.naDate(ui.plusDni(day, 1)));
  const [opened, z, lc] = await Promise.all([
    Deal.countDocuments({ guildId, createdAt: { $gte: od, $lt: doKiedy } }),
    T.zrealizowane(guildId, od, doKiedy),
    LegitCheck.countDocuments({ guildId, day }),
  ]);
  return { opened, done: z.ile, amountGr: z.kwotaGr, feeGr: z.feeGr, lc };
}
// najlepszy dzień w historii (przy remisie ten pierwszy)
const rekord = (guildId, pole) => Daily.findOne({ guildId, [pole]: { $gt: 0 } }).sort({ [pole]: -1, day: 1 }).lean();
const procent = (d) => (d.opened ? Math.min(100, (d.done / d.opened) * 100) : d.done ? 100 : 0);

async function karta(d) {
  const [lc, paid] = await Promise.all([rekord(d.guildId, 'lc'), rekord(d.guildId, 'amountGr')]);
  const zDnia = (x) => ` *(z ${ui.ts(ui.naDate(x.day), 'D')})*`;
  const saldo = d.joined - d.left;
  const rekordy = [
    lc ? wiersz('topka', 'recLc', lcTxt(lc.lc) + zDnia(lc)) : null,
    paid ? wiersz('medal', 'recPaid', ui.code(ui.zl(paid.amountGr)) + zDnia(paid)) : null,
  ].filter(Boolean);
  const czas = [
    ui.cta(ui.fill(TX.last, { v: ui.ts(d.updatedAt) }), e('kalendarz')),
    d.closed ? null : ui.cta(ui.fill(TX.next, { v: ui.ts(new Date(d.updatedAt.getTime() + CO_ILE)) }), e('kalendarz')),
  ].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: [
      wiersz('statystyki', 'day', ui.code(ui.dataTxt(ui.naDate(d.day)))),
      'sep',
      [wiersz('osoba', 'joined', osob(d.joined)), wiersz('osoba', 'left', osob(d.left)), wiersz('osoba', 'saldo', osob(saldo))].join('\n'),
      'sep',
      [wiersz('koszyk', 'opened', ticketow(d.opened)), wiersz('tak', 'done', ticketow(d.done)), wiersz('pinezka', 'pct', ui.code(`${procent(d).toFixed(2)}%`)), wiersz('pieniadze', 'paid', ui.code(ui.zl(d.amountGr))), wiersz('legit', 'lc', lcTxt(d.lc))].join('\n'),
      'sep',
      [...rekordy, ...(rekordy.length ? [''] : []), ...czas].join('\n'),
    ],
    banner: 'daily',
  });
}

// ───────────── karta na kanale ─────────────
async function kanal(guild) {
  const id = ids.channelId(guild.id, 'daily');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
}
// → true = karta wisi i ma świeże liczby
async function popraw(guild, d) {
  const ch = d.messageId && (await guild.channels.fetch(d.channelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(d.messageId).catch(() => null));
  if (!msg) return false;
  await ui.edytuj(msg, await karta(d));
  return true;
}
async function wykonaj(guild) {
  const dzis = ui.dzien();
  // skończone dni → ostateczne liczby (także wtedy, gdy bot o północy był wyłączony)
  for (const stary of await Daily.find({ guildId: guild.id, closed: false, day: { $lt: dzis } }).sort({ day: 1 }).lean()) {
    const d = await Daily.findOneAndUpdate({ _id: stary._id }, { $set: { ...(await liczby(guild.id, stary.day)), closed: true, updatedAt: new Date() } }, { new: true }).lean();
    await popraw(guild, d).catch((err) => console.error(`⚠️ Statystyki z ${stary.day}:`, err.message));
  }
  const d = await Daily.findOneAndUpdate({ guildId: guild.id, day: dzis }, { $set: { ...(await liczby(guild.id, dzis)), updatedAt: new Date() } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
  if (await popraw(guild, d)) return d;
  const ch = await kanal(guild);
  const msg = await ch?.send(await karta(d));
  if (msg) await Daily.updateOne({ _id: d._id }, { channelId: ch.id, messageId: msg.id });
  return d;
}
// jedno odświeżenie naraz – dwa razem zrobiłyby dwie karty
const kolejka = new Map(); // guildId → ostatnie odświeżenie
function odswiez(guild) {
  const p = (kolejka.get(guild.id) || Promise.resolve()).then(() => wykonaj(guild));
  kolejka.set(guild.id, p.catch(() => {}));
  return p;
}
// po zmianie liczb: kilka zmian pod rząd = jedna edycja
const czeka = new Map();
function zaplanuj(guild, ms = 5000) {
  if (!guild || czeka.has(guild.id)) return;
  const t = setTimeout(() => {
    czeka.delete(guild.id);
    odswiez(guild).catch((err) => console.error('⚠️ Dzienne statystyki:', err.message));
  }, ms);
  t.unref?.();
  czeka.set(guild.id, t);
}

// ───────────── wejścia i wyjścia ─────────────
async function dolicz(member, pole) {
  if (member.user?.bot) return;
  const zapis = () => Daily.updateOne({ guildId: member.guild.id, day: ui.dzien() }, { $inc: { [pole]: 1 } }, { upsert: true });
  await zapis().catch((err) => (err.code === 11000 ? zapis() : Promise.reject(err))); // dwie osoby naraz o północy – dokument już jest
  zaplanuj(member.guild);
}

async function tick(guild) {
  if (!ids.channelId(guild.id, 'daily')) return;
  const d = await Daily.findOne({ guildId: guild.id, day: ui.dzien() }, { updatedAt: 1, messageId: 1 }).lean();
  if (!d?.messageId || !d.updatedAt || Date.now() - d.updatedAt.getTime() >= CO_ILE) await odswiez(guild);
}

module.exports = {
  name: 'dzienne', tick, odswiez, zaplanuj, liczby, rekord, procent,
  events: { guildMemberAdd: (m) => dolicz(m, 'joined'), guildMemberRemove: (m) => dolicz(m, 'left') },
};
