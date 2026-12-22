// 💧 FastBuy™︲TIME OFF: Seller Panel → Request Time Off (od, do, powód) → wniosek na #time-off (Accept / Reject) →
// rola „On Vacation” od pierwszego do ostatniego dnia (bot sam ją daje i zdejmuje, także po restarcie). Na urlopie sprzedawcy
// nie da się wybrać w formularzu zakupu. Limit dni liczony osobno dla każdego miesiąca (config.vacation.daysPerMonth).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { TimeOff } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const V = config.vacation;
const DOBA = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Time Off');
const STATUS = { pending: 'Pending', accepted: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled' };
const dni = (n) => ui.odm(n, 'day');

// ───────────── DATY (zapis „2026-12-24”, liczone bez godzin – zmiana czasu niczego nie psuje) ─────────────
const MIESIACE = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const naDate = (d) => new Date(`${d}T12:00:00Z`);
const plus = (d, n) => new Date(naDate(d).getTime() + n * DOBA).toISOString().slice(0, 10);
const ladnie = (d) => `${Number(d.slice(8))} ${MIESIACE[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${d.slice(0, 4)}`; // „24 Dec 2026”
const okres = (u) => (u.from === u.to ? ladnie(u.from) : `${ladnie(u.from)} - ${ladnie(u.to)}`);
const ile = (od, do_) => Math.round((naDate(do_) - naDate(od)) / DOBA) + 1;
const lista = (od, do_) => Array.from({ length: ile(od, do_) }, (_, n) => plus(od, n));
const nazwaMiesiaca = (m) => `${MIESIACE[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
// „24.12”, „24/12/2026”, „24 Dec”, „2026-12-24”, „today”, „tomorrow” → „2026-12-24” (bez roku = najbliższy taki dzień)
function parsuj(txt) {
  const t = String(txt || '').trim().toLowerCase();
  const dzis = ui.dzien();
  if (t === 'today') return dzis;
  if (t === 'tomorrow') return plus(dzis, 1);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  const cyfry = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{4}|\d{2}))?\.?$/.exec(t);
  const slowo = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?(?:\s+(\d{4}))?$/.exec(t);
  const mies = slowo ? MIESIACE.findIndex((m) => m.toLowerCase().startsWith(slowo[2])) + 1 : Number(iso?.[2] || cyfry?.[2] || 0);
  const dz = iso?.[3] || cyfry?.[1] || slowo?.[1];
  if (!mies || !dz) return null;
  const buduj = (rok) => {
    const d = `${rok}-${String(mies).padStart(2, '0')}-${dz.padStart(2, '0')}`;
    const x = naDate(d);
    return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d ? d : null;
  };
  const rok = iso?.[1] || cyfry?.[3] || slowo?.[3];
  if (rok) return buduj(rok.length === 2 ? `20${rok}` : rok);
  const ten = Number(dzis.slice(0, 4));
  const d = buduj(ten);
  return !d || d < dzis ? buduj(ten + 1) : d;
}
// zajęte dni (zaakceptowane + czekające) → Map „2026-12” → liczba dni
async function zajete(guildId, userId) {
  const m = new Map();
  for (const u of await TimeOff.find({ guildId, userId, status: { $in: ['pending', 'accepted'] } }).lean()) for (const d of lista(u.from, u.to)) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  return m;
}

// ───────────── WIDOK I OKIENKO (Seller Panel) ─────────────
async function widok(guild, user) {
  const dzis = ui.dzien();
  const uzyte = (await zajete(guild.id, user.id)).get(dzis.slice(0, 7)) || 0;
  const plany = await TimeOff.find({ guildId: guild.id, userId: user.id, status: { $in: ['pending', 'accepted'] }, done: false, to: { $gte: dzis } }).sort({ from: 1 }).limit(10).lean();
  return ui.panel({
    title: 'Time Off',
    blocks: [
      {
        text: [
          ui.row('Remaining This Month', ui.code(dni(Math.max(0, V.daysPerMonth - uzyte))), e('calendar')),
          ...(plany.length ? ['', ...plany.map((u) => ui.li(`${ui.code(okres(u))} ${ui.code(STATUS[u.status])}`))] : []),
        ].join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: plany.length ? [ui.select('vc:cancel', 'Select time off to cancel...', plany.map((u) => ({ label: okres(u), value: u.code })))] : [],
    ephemeral: true,
  });
}
const okienko = () =>
  ui.modal('vc:newM', 'Request Time Off', [
    { id: 'from', label: 'First Day', placeholder: 'e.g. 24.12 or tomorrow', max: 20 },
    { id: 'to', label: 'Last Day (Inclusive)', placeholder: 'e.g. 27.12', max: 20 },
    { id: 'reason', label: 'Reason', placeholder: 'e.g. Family trip', max: 200 },
  ]);

// ───────────── KARTA WNIOSKU (#time-off) ─────────────
async function karta(guild, u) {
  const user = await guild.client.users.fetch(u.userId).catch(() => null);
  return ui.panel({
    title: 'Time Off Request',
    blocks: [
      {
        text: [
          ui.row('Seller', `<@${u.userId}>`, e('person')),
          ui.row('Period', `${ui.code(okres(u))} ${ui.code(dni(u.days))}`, e('calendar')),
          ui.row('Reason', ui.code(u.reason), e('pencil')),
          u.status === 'pending' ? null : ui.row('Status', ui.code(STATUS[u.status]), e('info')),
          u.decidedBy ? ui.row('Decision By', `<@${u.decidedBy}>`, e('shield')) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: u.status === 'pending' ? [ui.buttons(ui.button(`vc:ok:${u.code}`, 'Approve', e('ok')), ui.button(`vc:no:${u.code}`, 'Reject', e('no')))] : [],
    color: { accepted: ui.KOLORY.ok, rejected: ui.KOLORY.err }[u.status],
    footer: 'Time Off',
  });
}
async function odswiezKarte(guild, u) {
  const ch = u.channelId && (await guild.channels.fetch(u.channelId).catch(() => null));
  const msg = ch && u.messageId && (await ch.messages.fetch(u.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(guild, u))).catch(() => {});
}
async function pv(guild, userId, tresc, ikona, ...wiersze) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Time Off', small: true, blocks: [ui.zaczepka({ body: tresc }, ikona, ...wiersze)], footer: 'Time Off' })).catch(() => {});
}

async function zglos(i) {
  const od = parsuj(ui.wartosc(i, 'from'));
  const do_ = parsuj(ui.wartosc(i, 'to'));
  const dzis = ui.dzien();
  if (!od || !do_) return i.reply(ODP('Please enter the **date** in the format __24.12__ or __24 Dec__.', 'err'));
  if (od < plus(dzis, V.minAheadDays)) return i.reply(ODP(V.minAheadDays ? `Time off must be requested at least ${ui.code(dni(V.minAheadDays))} **in advance**.` : 'This date has **already passed**.', 'err'));
  if (do_ < od) return i.reply(ODP('The **last day** cannot be before the __first day__.', 'err'));
  if (od > plus(dzis, V.maxAheadDays)) return i.reply(ODP(`Time off can be planned up to ${ui.code(dni(V.maxAheadDays))} **in advance**.`, 'err'));
  const kolizja = await TimeOff.findOne({ guildId: i.guildId, userId: i.user.id, status: { $in: ['pending', 'accepted'] }, done: false, from: { $lte: do_ }, to: { $gte: od } }).lean();
  if (kolizja) return i.reply(ODP(`You have **already planned** time off for this period: ${ui.code(okres(kolizja))}.`, 'err'));
  // limit liczony w każdym miesiącu osobno (dłuższe urlopy odpadają od razu – bez liczenia setek dni)
  const m = ile(od, do_) > V.daysPerMonth * 2 ? null : await zajete(i.guildId, i.user.id);
  if (m) for (const d of lista(od, do_)) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  const ponad = m ? [...m].find(([k, n]) => n > V.daysPerMonth && k >= od.slice(0, 7) && k <= do_.slice(0, 7))?.[0] : od.slice(0, 7);
  if (ponad) return i.reply(ODP(`This request **exceeds** your limit of ${ui.code(dni(V.daysPerMonth))} in __${nazwaMiesiaca(ponad)}__.`, 'err'));
  const id = ids.channelId(i.guildId, 'vacations');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const u = await TimeOff.create({ guildId: i.guildId, code: ui.losowyKod(6).toUpperCase(), userId: i.user.id, from: od, to: do_, days: ile(od, do_), reason: ui.clean(ui.wartosc(i, 'reason')), channelId: ch.id });
  const msg = await ch.send(await karta(i.guild, u)).catch(async (err) => {
    await TimeOff.deleteOne({ _id: u._id });
    throw err;
  });
  u.messageId = msg.id;
  await u.save();
  return i.editReply(ui.forEdit(ODP('**Your request** has been __submitted__. You will receive the decision in a **DM**.')));
}

async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  if (akcja === 'newM' || akcja === 'cancel') {
    if (!ids.isSeller(i.member)) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
    if (akcja === 'newM') return zglos(i);
    await i.deferUpdate();
    const u = await TimeOff.findOne({ guildId: i.guildId, userId: i.user.id, code: i.values[0], status: { $in: ['pending', 'accepted'] }, done: false });
    if (u) {
      // trwający urlop kończy się dzisiaj (wykorzystane dni zostają), przyszły znika w całości
      const wczoraj = plus(ui.dzien(), -1);
      if (u.active && u.from <= wczoraj) u.set({ to: wczoraj, days: ile(u.from, wczoraj) });
      else u.set({ status: 'cancelled' });
      await u.save();
      await tick(i.guild);
      await odswiezKarte(i.guild, await TimeOff.findById(u._id).lean());
      await log(i.guild, 'team', 'Time Off Cancelled', [ui.row('Seller', `<@${i.user.id}>`), ui.row('Period', ui.code(okres(u)))], { user: i.user });
    }
    return i.editReply(ui.forEdit(await widok(i.guild, i.user)));
  }

  // decyzje administracji
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'no') return i.showModal(ui.modal(`vc:noM:${kod}`, 'Reject Time Off', [{ id: 'reason', label: 'Reason', placeholder: 'e.g. Too many sellers are away', max: 200 }]));
  if (akcja !== 'ok' && akcja !== 'noM') return null;
  const ok = akcja === 'ok';
  await i.deferReply({ flags: ui.EPH });
  const u = await TimeOff.findOneAndUpdate({ guildId: i.guildId, code: kod, status: 'pending', ...(ok ? { to: { $gte: ui.dzien() } } : {}) }, { status: ok ? 'accepted' : 'rejected', decidedBy: i.user.id }, { new: true });
  if (!u) return i.editReply(ui.forEdit(ODP('This request has **already been reviewed** or has __expired__.', 'err')));
  await odswiezKarte(i.guild, u);
  if (ok) {
    const user = await i.client.users.fetch(u.userId).catch(() => null);
    if (user) await require('./team.js').zmiana(i.guild, { tytul: 'Time Off', staffId: i.user.id, osoba: user, wiersze: [['Period', ui.code(okres(u)), 'calendar']], pv: '**Your time off** has been __approved__.' });
    await tick(i.guild); // urlop od dzisiaj → rola od razu
  } else {
    const reason = ui.clean(ui.wartosc(i, 'reason'));
    await pv(i.guild, u.userId, '**Your time off request** has been __rejected__.', 'no', ui.row('Period', ui.code(okres(u))), ui.row('Reason', ui.code(reason)));
    await log(i.guild, 'team', 'Time Off Rejected', [ui.row('Seller', `<@${u.userId}>`), ui.row('Period', ui.code(okres(u))), ui.row('Reason', ui.code(reason)), ui.row('Decision By', `<@${i.user.id}>`)]);
  }
  registry.refreshSoon(i.guild, 'admin');
  return i.editReply(ui.forEdit(ODP(`The time off of <@${u.userId}> has been **${ok ? 'approved' : 'rejected'}**.`)));
}

// co minutę: start urlopu → rola, koniec → rola znika, nierozpatrzone wnioski po terminie odpadają same
async function tick(guild) {
  const dzis = ui.dzien();
  const rola = ids.roleId(guild.id, 'vacation');
  const ustawRole = async (userId, daj) => {
    const m = rola && (await guild.members.fetch(userId).catch(() => null));
    if (m) await (daj ? m.roles.add(rola, 'Time off') : m.roles.remove(rola, 'Time off ended')).catch((err) => console.error('⚠️ Ranga urlopu:', err.message));
    registry.refreshSoon(guild, 'sellers');
  };
  for (const u of await TimeOff.find({ guildId: guild.id, status: 'accepted', done: false, active: false, from: { $lte: dzis }, to: { $gte: dzis } })) {
    await ustawRole(u.userId, true);
    u.active = true;
    await u.save();
  }
  for (const u of await TimeOff.find({ guildId: guild.id, done: false, $or: [{ status: 'accepted', to: { $lt: dzis } }, { status: 'cancelled' }] })) {
    if (u.active) {
      await ustawRole(u.userId, false);
      await pv(guild, u.userId, '**Your time off** has __ended__. Welcome back.', 'sun');
    }
    u.set({ active: false, done: true });
    await u.save();
  }
  for (const u of await TimeOff.find({ guildId: guild.id, status: 'pending', to: { $lt: dzis } })) {
    u.set({ status: 'rejected', done: true });
    await u.save();
    await odswiezKarte(guild, u);
    await pv(guild, u.userId, '**Your time off request** has __expired__.', 'time', ui.row('Period', ui.code(okres(u))));
  }
}

module.exports = { name: 'urlopy', prefix: 'vc', handle, tick, widok, okienko, parsuj, plus };
