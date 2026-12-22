// 💙 kxnto™︲URLOPY SPRZEDAWCÓW: Panel Sprzedawcy → Zgłoś Urlop (od, do, powód) → wniosek na #urlopy (Akceptuj / Odrzuć) →
// rola „Urlop” od pierwszego do ostatniego dnia (bot sam ją daje i zdejmuje – także po restarcie) + karta „URLOP” na #zmiany.
// Limit dni liczony osobno dla każdego miesiąca (config.vacation.daysPerMonth).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Urlop } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const V = config.vacation;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Urlop');
const STATUS = { pending: 'Czeka Na Decyzję', accepted: 'Zaakceptowany', rejected: 'Odrzucony', cancelled: 'Anulowany' };
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');

// ───────────── DATY (zapis „2026-12-24”, liczone bez godzin – zmiana czasu niczego nie psuje) ─────────────
const naDate = (d) => new Date(`${d}T12:00:00Z`);
const plus = (d, n) => new Date(naDate(d).getTime() + n * 86400000).toISOString().slice(0, 10);
const ladnie = (d) => d.split('-').reverse().join('.');
const ile = (od, do_) => Math.round((naDate(do_) - naDate(od)) / 86400000) + 1;
const lista = (od, do_) => Array.from({ length: ile(od, do_) }, (_, n) => plus(od, n));
// „24.12”, „24.12.2026”, „24-12”, „dzisiaj”, „jutro” → „2026-12-24” (bez roku = najbliższy taki dzień)
function parsuj(txt) {
  const t = String(txt || '').trim().toLowerCase();
  const dzis = ui.dzien();
  if (/^dzi(s|ś)(iaj)?$/.test(t)) return dzis;
  if (t === 'jutro') return plus(dzis, 1);
  const m = /^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{4}|\d{2}))?\.?$/.exec(t);
  if (!m) return null;
  const buduj = (rok) => {
    const d = `${rok}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    const x = naDate(d);
    return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d ? d : null;
  };
  if (m[3]) return buduj(m[3].length === 2 ? `20${m[3]}` : m[3]);
  const rok = Number(dzis.slice(0, 4));
  const d = buduj(rok);
  return d && d < dzis ? buduj(rok + 1) : d;
}

const MIESIACE = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const nazwaMiesiaca = (m) => `${MIESIACE[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
// zajęte dni (zaakceptowane + czekające) → Map „2026-12” → liczba dni
async function zajete(guildId, userId) {
  const m = new Map();
  for (const u of await Urlop.find({ guildId, userId, status: { $in: ['pending', 'accepted'] } }).lean()) for (const d of lista(u.from, u.to)) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  return m;
}

// ───────────── SPRAWDŹ URLOP ─────────────
async function widok(guild, user) {
  const dzis = ui.dzien();
  const mies = dzis.slice(0, 7);
  const uzyte = (await zajete(guild.id, user.id)).get(mies) || 0;
  const plany = await Urlop.find({ guildId: guild.id, userId: user.id, status: { $in: ['pending', 'accepted'] }, done: false, to: { $gte: dzis } }).sort({ from: 1 }).limit(10).lean();
  return ui.panel({
    title: 'Sprawdź Urlop',
    blocks: [
      {
        text: [
          ui.row('Miesiąc', ui.code(nazwaMiesiaca(mies)), e('calendar')),
          ui.row('Zostało', `${ui.code(dni(Math.max(0, V.daysPerMonth - uzyte)))} ${ui.code(ui.pasek(1 - uzyte / V.daysPerMonth, 7))}`, e('time')),
          ui.row('Wykorzystane', ui.code(`${uzyte}/${V.daysPerMonth}`), e('chart')),
          '',
          ...(plany.length ? plany.map((u) => ui.li(`${ui.code(`${ladnie(u.from)} - ${ladnie(u.to)}`)} ${ui.code(u.active ? 'Trwa' : STATUS[u.status])}`)) : [ui.quote('**Nie masz** zaplanowanego urlopu - klawiatura __w dłoń__!', e('info'))]),
        ].join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: plany.length ? [ui.select('ur:anuluj', 'Wybierz urlop, który chcesz anulować...', plany.map((u) => ({ label: `${ladnie(u.from)} - ${ladnie(u.to)}`, value: u.code, emoji: e('no') })))] : [],
    ephemeral: true,
    footer: 'Panel Sprzedawcy',
  });
}

const okienko = () =>
  ui.modal('ur:zglosM', 'Zgłoś Urlop', [
    { id: 'od', label: 'Od Kiedy?', placeholder: 'np. 24.12 albo jutro', max: 10 },
    { id: 'do', label: 'Do Kiedy? (Włącznie)', placeholder: 'np. 27.12', max: 10 },
    { id: 'powod', label: 'Powód', style: 'paragraph', placeholder: 'np. Wyjazd na święta', max: 300 },
  ]);

// ───────────── KARTA WNIOSKU (#urlopy) ─────────────
async function karta(guild, u) {
  const user = await guild.client.users.fetch(u.userId).catch(() => null);
  const czeka = u.status === 'pending';
  return ui.panel({
    title: 'Wniosek O Urlop',
    blocks: [
      {
        text: [ui.row('Sprzedawca', `<@${u.userId}>`, e('person')), ui.row('Termin', ui.code(`${ladnie(u.from)} - ${ladnie(u.to)}`), e('calendar')), ui.row('Długość', ui.code(dni(u.days)), e('time')), ui.row('Powód', ui.code(u.reason), e('pencil')), ui.row('Status', ui.code(STATUS[u.status]), e('info')), u.decidedBy ? ui.row('Decyzja', `<@${u.decidedBy}>`, e('shield')) : null].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: czeka ? ui.stack(ui.button(`ur:ok:${u.code}`, 'Akceptuj Urlop', e('ok')), ui.button(`ur:nie:${u.code}`, 'Odrzuć Urlop', e('no'))) : [],
    color: u.status === 'accepted' ? ui.KOLORY.ok : u.status === 'rejected' ? ui.KOLORY.err : undefined,
    footer: `Urlopy | ${u.code}`,
  });
}
async function odswiezKarte(guild, u) {
  const ch = u.channelId && (await guild.channels.fetch(u.channelId).catch(() => null));
  const msg = ch && u.messageId && (await ch.messages.fetch(u.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(guild, u))).catch(() => {});
}
async function pv(guild, userId, tresc, ikona, wiersze = []) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Urlop', small: true, blocks: [[ui.quote(tresc, e(ikona)), ...wiersze.filter(Boolean)].join('\n')], footer: 'Urlopy' })).catch(() => {});
}

async function zglos(i) {
  const od = parsuj(ui.wartosc(i, 'od'));
  const do_ = parsuj(ui.wartosc(i, 'do'));
  const dzis = ui.dzien();
  if (!od || !do_) return i.reply(ODP('Ups, **zła data** - wpisz ją jak __24.12__ albo __24.12.2026__.', 'err'));
  if (od < plus(dzis, V.minAheadDays)) return i.reply(ODP(V.minAheadDays ? `Urlop zgłaszasz **minimum** ${ui.code(dni(V.minAheadDays))} wcześniej!` : 'Ta data **już minęła**!', 'err'));
  if (do_ < od) return i.reply(ODP('Koniec urlopu jest **przed** jego __początkiem__!', 'err'));
  if (od > plus(dzis, V.maxAheadDays)) return i.reply(ODP(`Urlop zaplanujesz **max** ${ui.code(dni(V.maxAheadDays))} do przodu.`, 'err'));
  if (ile(od, do_) > V.daysPerMonth * 2) return i.reply(ODP(`To **za długo** - masz ${ui.code(dni(V.daysPerMonth))} urlopu na __miesiąc__.`, 'err'));
  const kolizja = await Urlop.findOne({ guildId: i.guildId, userId: i.user.id, status: { $in: ['pending', 'accepted'] }, done: false, from: { $lte: do_ }, to: { $gte: od } }).lean();
  if (kolizja) return i.reply(ODP(`Masz już urlop w tym czasie: ${ui.code(`${ladnie(kolizja.from)} - ${ladnie(kolizja.to)}`)}.`, 'err'));
  const m = await zajete(i.guildId, i.user.id);
  for (const d of lista(od, do_)) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  const ponad = [...m].find(([k, n]) => n > V.daysPerMonth && k >= od.slice(0, 7) && k <= do_.slice(0, 7));
  if (ponad) return i.reply(ODP(`**${nazwaMiesiaca(ponad[0])}** - przekroczysz limit ${ui.code(dni(V.daysPerMonth))} o ${ui.code(dni(ponad[1] - V.daysPerMonth))}. **Skróć** urlop!`, 'err'));
  const id = ids.channelId(i.guildId, 'vacations');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  let u = null;
  for (let n = 0; n < 5 && !u; n += 1)
    u = await Urlop.create({ guildId: i.guildId, code: ui.losowyKod(6).toUpperCase(), userId: i.user.id, from: od, to: do_, days: ile(od, do_), reason: ui.wartosc(i, 'powod'), channelId: ch.id }).catch((err) => {
      if (err.code === 11000) return null;
      throw err;
    });
  if (!u) throw new Error('Nie udało się wylosować kodu urlopu');
  const msg = await ch.send(await karta(i.guild, u));
  u.messageId = msg.id;
  await u.save();
  return i.editReply(ui.forEdit(ODP(`**Wniosek wysłany!** ${ui.code(`${ladnie(od)} - ${ladnie(do_)}`)} (${ui.code(dni(u.days))}) czeka na __decyzję__ - dam znać na **PV**.`)));
}

async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  if (akcja === 'zglosM' || akcja === 'anuluj') {
    if (!ids.isSeller(i.member)) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
    if (akcja === 'zglosM') return zglos(i);
    await i.deferUpdate();
    // trwający urlop kończy się dzisiaj (dni już wykorzystane zostają), przyszły znika w całości
    const u = await Urlop.findOne({ guildId: i.guildId, userId: i.user.id, code: i.values[0], status: { $in: ['pending', 'accepted'] }, done: false });
    if (u) {
      const dzis = ui.dzien();
      if (u.active && u.from < dzis) u.set({ to: plus(dzis, -1), days: ile(u.from, plus(dzis, -1)) });
      else u.set({ status: 'cancelled' });
      await u.save();
      await tick(i.guild);
      await odswiezKarte(i.guild, await Urlop.findById(u._id).lean());
      await log(i.guild, 'team', 'Urlop Anulowany', [ui.row('Sprzedawca', `<@${i.user.id}>`), ui.row('Termin', ui.code(`${ladnie(u.from)} - ${ladnie(u.to)}`))], { user: i.user });
    }
    return i.editReply(ui.forEdit(await widok(i.guild, i.user)));
  }

  // decyzje administracji
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'nie') return i.showModal(ui.modal(`ur:nieM:${kod}`, 'Odrzuć Urlop', [{ id: 'powod', label: 'Powód', style: 'paragraph', max: 300 }]));
  if (akcja === 'ok' || akcja === 'nieM') {
    const ok = akcja === 'ok';
    const spozniony = ok && (await Urlop.exists({ guildId: i.guildId, code: kod, status: 'pending', to: { $lt: ui.dzien() } }));
    if (spozniony) return i.reply(ODP('Ten termin **już minął** - zaraz sam się __odrzuci__.', 'err'));
    const u = await Urlop.findOneAndUpdate({ guildId: i.guildId, code: kod, status: 'pending' }, { status: ok ? 'accepted' : 'rejected', decidedBy: i.user.id }, { new: true });
    if (!u) return i.reply(ODP('Ten wniosek jest **już rozpatrzony**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await odswiezKarte(i.guild, u);
    const termin = ui.code(`${ladnie(u.from)} - ${ladnie(u.to)}`);
    if (ok) {
      const user = await i.client.users.fetch(u.userId).catch(() => null);
      if (user)
        await require('./team.js').zmiana(i.guild, {
          tytul: 'Urlop', staffId: i.user.id, osoba: user,
          wiersze: [['Termin', termin, 'calendar'], ['Długość', ui.code(dni(u.days)), 'time'], ['Powód', ui.code(u.reason), 'pencil']],
          pv: `**Urlop zaakceptowany!** Odpocznij od __kodu__ - rangę **Urlop** dostaniesz i stracisz sam.`,
        });
      await tick(i.guild);
    } else {
      const powod = ui.wartosc(i, 'powod');
      await pv(i.guild, u.userId, `Twój urlop ${termin} został __odrzucony__.`, 'no', [ui.row('Powód', ui.code(powod))]);
      await log(i.guild, 'team', 'Urlop Odrzucony', [ui.row('Sprzedawca', `<@${u.userId}>`), ui.row('Termin', termin), ui.row('Powód', ui.code(powod)), ui.row('Decyzja', `<@${i.user.id}>`)]);
    }
    return i.editReply(ui.forEdit(ODP(ok ? `**Zaakceptowano** urlop <@${u.userId}>.` : `**Odrzucono** urlop <@${u.userId}>.`)));
  }
  return null;
}

// co minutę: start urlopu → rola, koniec → rola znika, wnioski po terminie odrzucają się same
async function tick(guild) {
  const dzis = ui.dzien();
  const rola = ids.roleId(guild.id, 'urlop');
  const ustawRole = async (userId, daj) => {
    const m = rola && (await guild.members.fetch(userId).catch(() => null));
    if (m) await (daj ? m.roles.add(rola, 'Urlop') : m.roles.remove(rola, 'Koniec urlopu')).catch(() => {});
  };
  for (const u of await Urlop.find({ guildId: guild.id, status: 'accepted', done: false, active: false, from: { $lte: dzis }, to: { $gte: dzis } })) {
    await ustawRole(u.userId, true);
    u.active = true;
    await u.save();
  }
  for (const u of await Urlop.find({ guildId: guild.id, done: false, $or: [{ status: 'accepted', to: { $lt: dzis } }, { status: 'cancelled' }] })) {
    if (u.active) {
      await ustawRole(u.userId, false);
      await pv(guild, u.userId, '**Koniec urlopu!** Klawiatura **czeka** - __lecimy z kodem__!', 'rocket');
    }
    u.set({ active: false, done: true });
    await u.save();
  }
  for (const u of await Urlop.find({ guildId: guild.id, status: 'pending', to: { $lt: dzis } })) {
    u.set({ status: 'rejected', done: true });
    await u.save();
    await odswiezKarte(guild, u);
    await pv(guild, u.userId, `Wniosek ${ui.code(`${ladnie(u.from)} - ${ladnie(u.to)}`)} **przepadł** - nikt nie zdążył go __rozpatrzyć__.`, 'time');
  }
}

module.exports = { name: 'urlopy', prefix: 'ur', handle, tick, widok, okienko, parsuj, plus };
