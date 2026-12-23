// 💧 Anatrade™︲URLOPY (#urlopy i /urlop): „Weź Urlop” (od, do, powód) → wniosek na kanale z „Przyjmij” / „Odrzuć” dla administracji
// → ranga „Urlop” od pierwszego do ostatniego dnia (bot sam ją daje i zabiera, także po restarcie) + karta na #zmiany-w-ekipie.
// Limit dni liczy się osobno dla każdego miesiąca (config.vacation.daysPerMonth).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const team = require('./team.js');
const sellers = require('../services/sellers.js');
const { Vacation } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const V = config.vacation;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, 'Urlop');
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');
const TRWAJA = { $in: ['pending', 'accepted'] };

registry.register('vacations', async () => {
  const tx = config.texts.vacations;
  return ui.staly({ title: tx.title, blocks: [ui.zaczepka(tx, 'urlop')], rows: [ui.buttons(ui.button('ur:new', tx.button, e('urlop')), ui.button('ur:moje', 'Moje Urlopy', e('kalendarz')))], banner: 'vacations', footer: 'Urlopy' });
});

// ───────────── DATY („2026-12-24”, liczone bez godzin – zmiana czasu niczego nie psuje) ─────────────
const ladnie = (d) => d.split('-').reverse().join('.');
const termin = (u) => (u.from === u.to ? ladnie(u.from) : `${ladnie(u.from)} - ${ladnie(u.to)}`);
const ile = (od, doKiedy) => Math.round((ui.naDate(doKiedy) - ui.naDate(od)) / DZIEN) + 1;
const lista = (od, doKiedy) => Array.from({ length: ile(od, doKiedy) }, (_, n) => ui.plusDni(od, n));
// „24.12”, „24.12.2026”, „24-12”, „dzisiaj”, „jutro” → „2026-12-24” (bez roku = najbliższy taki dzień)
function parsuj(txt) {
  const t = String(txt || '').trim().toLowerCase();
  const dzis = ui.dzien();
  if (/^dzi[sś](iaj)?$/.test(t)) return dzis;
  if (t === 'jutro') return ui.plusDni(dzis, 1);
  const m = /^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{4}|\d{2}))?\.?$/.exec(t);
  if (!m) return null;
  const buduj = (rok) => {
    const d = `${rok}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    const x = ui.naDate(d);
    return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d ? d : null; // 31.02 odpada
  };
  if (m[3]) return buduj(m[3].length === 2 ? `20${m[3]}` : m[3]);
  const rok = Number(dzis.slice(0, 4));
  const d = buduj(rok);
  return d && d < dzis ? buduj(rok + 1) : d;
}
const MIESIACE = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const nazwaMiesiaca = (m) => `${MIESIACE[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
// dni urlopu w każdym miesiącu (przyjęte + czekające) → Map „2026-12” → liczba dni
function naMiesiace(urlopy) {
  const m = new Map();
  for (const u of urlopy) for (const d of lista(u.from, u.to)) m.set(d.slice(0, 7), (m.get(d.slice(0, 7)) || 0) + 1);
  return m;
}
const moje = (guildId, userId) => Vacation.find({ guildId, userId, status: TRWAJA }).sort({ from: 1 }).lean();

// ───────────── WNIOSEK ─────────────
const okienko = () =>
  ui.modal('ur:newM', 'Weź Urlop', [
    { id: 'od', label: 'Od Kiedy?', placeholder: 'np. 24.12 albo jutro', max: 10 },
    { id: 'do', label: 'Do Kiedy? (Włącznie)', placeholder: 'np. 27.12', max: 10 },
    { id: 'powod', label: 'Powód', style: 'paragraph', placeholder: 'np. wyjazd na święta', max: 300 },
  ]);
const STAN = { pending: 'Wniosek O Urlop', accepted: 'Urlop Przyjęty', rejected: 'Urlop Odrzucony', cancelled: 'Urlop Anulowany' };
const wierszeTerminu = (u) => [ui.row('Termin', ui.code(termin(u)), e('kalendarz')), ui.row('Długość', ui.code(dni(u.days)), e('zegar'))];
async function karta(guild, u) {
  const user = await guild.client.users.fetch(u.userId).catch(() => null);
  return ui.panel({
    title: STAN[u.status],
    blocks: [{ text: [ui.row('Osoba', `<@${u.userId}>`, e('osoba')), ...wierszeTerminu(u), ui.row('Powód', ui.code(u.reason), e('info')), u.decidedBy ? ui.row('Decyzja', `<@${u.decidedBy}>`, e('korona')) : null].filter(Boolean).join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: u.status === 'pending' ? [ui.buttons(ui.button(`ur:ok:${u.code}`, 'Przyjmij', e('tak')), ui.button(`ur:nie:${u.code}`, 'Odrzuć', e('nie')))] : [],
    footer: 'Urlopy',
  });
}
async function odswiezKarte(guild, u) {
  const ch = u.channelId && (await guild.channels.fetch(u.channelId).catch(() => null));
  const msg = ch && u.messageId && (await ch.messages.fetch(u.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(guild, u))).catch((err) => console.error('⚠️ Karta urlopu:', err.message));
}
async function pv(guild, userId, tytul, wiersze) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  await u?.send(ui.panel({ title: tytul, small: true, blocks: [wiersze.filter(Boolean).join('\n')], footer: 'Urlopy' })).catch(() => {});
}
// → powód odmowy albo null
async function sprawdz(guildId, userId, od, doKiedy) {
  const dzis = ui.dzien();
  if (!od || !doKiedy) return `**Datę** wpisz tak: ${ui.code('24.12')} albo ${ui.code('24.12.2026')}.`;
  if (od < dzis) return 'Ta data **już** __minęła__.';
  if (doKiedy < od) return 'Koniec urlopu jest **przed** jego __początkiem__.';
  if (od > ui.plusDni(dzis, V.maxAheadDays)) return `**Urlop** zaplanujesz najdalej na ${ui.code(dni(V.maxAheadDays))} do przodu.`;
  if (ile(od, doKiedy) > V.daysPerMonth * 2) return `**Za długo** - w miesiącu masz ${ui.code(dni(V.daysPerMonth))} urlopu.`;
  const zajete = await moje(guildId, userId);
  const kolizja = zajete.find((u) => !u.done && u.from <= doKiedy && u.to >= od);
  if (kolizja) return `**Masz już** urlop w tym czasie: ${ui.code(termin(kolizja))}.`;
  const ponad = [...naMiesiace([...zajete, { from: od, to: doKiedy }])].find(([m, n]) => n > V.daysPerMonth && m >= od.slice(0, 7) && m <= doKiedy.slice(0, 7));
  return ponad ? `**${nazwaMiesiaca(ponad[0])}** - to o ${ui.code(dni(ponad[1] - V.daysPerMonth))} za dużo.` : null;
}
const wysylane = new Set(); // dwa kliknięcia naraz = jeden wniosek
async function wyslij(i) {
  const od = parsuj(ui.wartosc(i, 'od'));
  const doKiedy = parsuj(ui.wartosc(i, 'do'));
  const klucz = `${i.guildId}:${i.user.id}`;
  if (wysylane.has(klucz)) return i.reply(ODP('**Spokojnie**, już __wysyłamy__!', 'info'));
  wysylane.add(klucz);
  try {
    const stop = await sprawdz(i.guildId, i.user.id, od, doKiedy);
    if (stop) return await i.reply(ODP(stop, 'err'));
    const id = ids.channelId(i.guildId, 'vacations');
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (!ch) return await i.reply(ODP(config.texts.errors.notSetup, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const u = await Vacation.create({ guildId: i.guildId, code: ui.kodDuzy(6), userId: i.user.id, from: od, to: doKiedy, days: ile(od, doKiedy), reason: ui.clean(ui.wartosc(i, 'powod')), channelId: ch.id });
    try {
      u.messageId = (await ch.send(await karta(i.guild, u))).id;
      await u.save();
    } catch (err) {
      await Vacation.deleteOne({ _id: u._id }); // bez karty nikt by go nie rozpatrzył
      throw err;
    }
    sticky.poWiadomosci(ch, 'vacations');
    return await i.editReply(ui.forEdit(ODP('**Wysłane!** Decyzja przyjdzie do Ciebie na __PV__.')));
  } finally {
    wysylane.delete(klucz);
  }
}

// ───────────── MOJE URLOPY ─────────────
async function widok(guild, user) {
  const dzis = ui.dzien();
  const wszystkie = await moje(guild.id, user.id);
  const zostalo = Math.max(0, V.daysPerMonth - (naMiesiace(wszystkie).get(dzis.slice(0, 7)) || 0));
  const plany = wszystkie.filter((u) => !u.done && u.to >= dzis).slice(0, 10);
  return ui.panel({
    title: 'Moje Urlopy',
    blocks: [{ text: [ui.row('Zostało W Tym Miesiącu', ui.code(dni(zostalo)), e('kalendarz')), ...(plany.length ? ['', ...plany.map((u) => ui.li(`${ui.code(termin(u))} - ${u.active ? '**trwa**' : u.status === 'accepted' ? '**przyjęty**' : 'czeka na __decyzję__'}`, e('urlop')))] : [])].join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }],
    rows: plany.length ? [ui.select('ur:del', 'Wybierz urlop, który chcesz anulować...', plany.map((u) => ({ label: termin(u), value: u.code, emoji: e('urlop') })))] : [],
    ephemeral: true,
    footer: 'Urlopy',
  });
}
async function anuluj(i, code) {
  const u = await Vacation.findOne({ guildId: i.guildId, userId: i.user.id, code, status: TRWAJA, done: false });
  if (!u) return false;
  // trwający urlop kończy się dzisiaj (wykorzystane dni zostają), przyszły znika w całości
  const wczoraj = ui.plusDni(ui.dzien(), -1);
  if (u.active && u.from <= wczoraj) u.set({ to: wczoraj, days: ile(u.from, wczoraj) });
  else u.set({ status: 'cancelled' });
  await u.save();
  await tick(i.guild);
  await odswiezKarte(i.guild, u);
  await log(i.guild, 'team', 'Urlop Anulowany', [ui.row('Osoba', `<@${i.user.id}>`, e('osoba')), ui.row('Termin', ui.code(termin(u)), e('kalendarz'))], { user: i.user });
  return true;
}

async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (['new', 'newM', 'moje', 'del'].includes(akcja)) {
    if (!ids.isTeam(i.member)) return i.reply(ODP(config.texts.errors.noTeam, 'err'));
    if (akcja === 'new') return i.showModal(okienko());
    if (akcja === 'newM') return wyslij(i);
    if (akcja === 'moje') return i.reply(await widok(i.guild, i.user));
    await i.deferUpdate();
    const ok = await anuluj(i, i.values[0]);
    await i.editReply(ui.forEdit(await widok(i.guild, i.user)));
    return i.followUp(ok ? ODP('**Urlop** jest już __anulowany__.') : ODP('Ten urlop **już się** __skończył__.', 'info'));
  }
  // decyzje administracji
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'nie') return i.showModal(ui.modal(`ur:nieM:${code}`, 'Odrzuć Urlop', [{ id: 'powod', label: 'Powód', style: 'paragraph', placeholder: 'np. w tym czasie nie ma kto wydawać kaski', max: 300 }]));
  if (akcja === 'ok' || akcja === 'nieM') {
    const przyjety = akcja === 'ok';
    const u = await Vacation.findOneAndUpdate({ guildId: i.guildId, code, status: 'pending', to: { $gte: ui.dzien() } }, { status: przyjety ? 'accepted' : 'rejected', decidedBy: i.user.id }, { new: true }).lean();
    if (!u) return i.reply(ODP('Ten wniosek jest już **rozpatrzony**.', 'info'));
    await i.deferReply({ flags: ui.EPH });
    await odswiezKarte(i.guild, u);
    const dane = [['Termin', ui.code(termin(u)), 'kalendarz'], ['Długość', ui.code(dni(u.days)), 'zegar']];
    if (przyjety) {
      const osoba = await i.client.users.fetch(u.userId).catch(() => null);
      if (osoba) await team.zmiana(i.guild, { tytul: 'Urlop', byId: i.user.id, osoba, wiersze: dane });
      await tick(i.guild); // urlop od dzisiaj = ranga od razu
    } else {
      const powod = ui.row('Powód', ui.code(ui.clean(ui.wartosc(i, 'powod'))), e('info'));
      await pv(i.guild, u.userId, 'Urlop Odrzucony', [ui.row('Termin', ui.code(termin(u)), e('kalendarz')), powod]);
      await log(i.guild, 'team', 'Urlop Odrzucony', [ui.row('Osoba', `<@${u.userId}>`, e('osoba')), ...wierszeTerminu(u), powod, ui.row('Decyzja', `<@${i.user.id}>`, e('korona'))]);
    }
    return i.editReply(ui.forEdit(ODP(`**Urlop** <@${u.userId}> jest __${przyjety ? 'przyjęty' : 'odrzucony'}__.`)));
  }
  return null;
}

// co minutę: start urlopu → ranga, koniec → ranga znika, wnioski po terminie odrzucają się same
async function tick(guild) {
  const dzis = ui.dzien();
  const rola = ids.roleId(guild.id, 'vacation');
  const ustaw = async (userId, daj) => {
    const m = rola && (await guild.members.fetch(userId).catch(() => null));
    if (!m) return;
    await (daj ? m.roles.add(rola, 'Urlop') : m.roles.remove(rola, 'Koniec urlopu')).catch((err) => console.error('⚠️ Ranga Urlop:', err.message));
    if (daj && ids.maRole(m, ['duty'])) await sellers.dyzur(guild, m, null); // na urlopie nie ma dyżuru
  };
  for (const u of await Vacation.find({ guildId: guild.id, status: 'accepted', done: false, active: false, from: { $lte: dzis }, to: { $gte: dzis } })) {
    await ustaw(u.userId, true);
    u.active = true;
    await u.save();
  }
  for (const u of await Vacation.find({ guildId: guild.id, done: false, $or: [{ status: 'accepted', to: { $lt: dzis } }, { status: 'cancelled' }] })) {
    if (u.active) {
      await ustaw(u.userId, false);
      await pv(guild, u.userId, 'Koniec Urlopu', [ui.quote('**Fajnie**, że znowu __jesteś__!', e('urlop'))]);
    }
    u.set({ active: false, done: true });
    await u.save();
  }
  for (const u of await Vacation.find({ guildId: guild.id, status: 'pending', to: { $lt: dzis } })) {
    u.set({ status: 'rejected', done: true });
    await u.save();
    await odswiezKarte(guild, u);
  }
}
async function messageCreate(msg) {
  if (msg.guild && !msg.author.bot && msg.channelId === ids.channelId(msg.guild.id, 'vacations')) sticky.poWiadomosci(msg.channel, 'vacations');
}

module.exports = { name: 'urlopy', prefix: 'ur', handle, tick, events: { messageCreate }, widok, okienko, parsuj };
