// 🦀 CrabCommunity︲KARY OD EKIPY: ostrzeżenia, wyciszenia, wyrzucenia i bany (też na czas) z numerem, powodem i historią w MongoDB.
// Za kolejne ostrzeżenia bot sam daje mocniejszą karę (config.punish.auto), a ban na czas sam zdejmuje – także po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const team = require('./team.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Punishment, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const P = config.punish;
const TX = config.texts.punish;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const MAX_CISZY = 28 * DZIEN; // tyle najwyżej pozwala Discord
const IKONA = { warn: 'uwaga', timeout: 'wycisz', kick: 'wyjscie', ban: 'mlotek' };
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const numer = (guildId) => Counter.nastepny(`kara:${guildId}`);
const aktywne = (guildId, userId) => Punishment.countDocuments({ guildId, userId, kind: 'warn', removedBy: null, createdAt: { $gte: new Date(Date.now() - P.warnDays * DZIEN) } });
const opis = (k) => `${TX[k.kind]} #${k.number}`;

// ───────────── KARA ─────────────
async function naPV(user, guild, { kind, reason, until }) {
  const url = kind !== 'kick' && kind !== 'ban' && ids.channelUrl(guild.id, 'tickets');
  const tresc = [ui.quote(ui.fill(TX.dm[kind], { when: until ? ui.ts(until, 'f') : '' }), e(IKONA[kind])), ui.row('Powód', ui.code(reason), e('info')), until && kind === 'ban' ? ui.row('Do Kiedy', ui.ts(until, 'f'), e('zegar')) : null];
  if (url) tresc.push('', ui.cta(ui.fill(TX.appeal, { channel: ids.channelMention(guild.id, 'tickets') })));
  await user.send(ui.panel({ title: TX[kind], blocks: [tresc.filter((x) => x !== null).join('\n')], color: ui.KOLORY.err, rows: url ? [ui.buttons(ui.linkButton(url, 'Odwołaj Się', e('ticket')))] : [] })).catch(() => {});
}
// → { k, tekst } albo { blad }; ms = na jak długo (wyciszenie, ban na czas), auto = kara za kolejne ostrzeżenia
async function daj(guild, user, kind, { reason, ms = 0, byId, auto = false }) {
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (kind !== 'ban' && !member) return { blad: config.texts.errors.notHere };
  if (member && kind !== 'warn' && !KARY[kind].moze(member)) return { blad: TX.cant };
  const powod = ui.tnij(ui.clean(reason) || 'Łamanie regulaminu', 300);
  const until = ms ? new Date(Date.now() + ms) : null;
  const wLogu = `${powod} (${config.name})`.slice(0, 500);
  if (kind === 'kick' || kind === 'ban') await naPV(user, guild, { kind, reason: powod, until }); // potem bot może już nie mieć z tą osobą wspólnego serwera
  try {
    if (kind === 'ban') {
      oznacz(user.id);
      await guild.members.ban(user.id, { reason: wLogu, deleteMessageSeconds: 24 * 60 * 60 });
    } else if (kind !== 'warn') await KARY[kind].zrob(member, wLogu, ms);
  } catch (err) {
    console.error(`⚠️ ${TX[kind]}:`, err.message);
    return { blad: TX.cant };
  }
  const k = (await Punishment.create({ guildId: guild.id, number: await numer(guild.id), userId: user.id, kind, reason: powod, ms, until, byId })).toObject();
  if (kind === 'warn' || kind === 'timeout') await naPV(user, guild, { kind, reason: powod, until });
  const n = kind === 'warn' ? await aktywne(guild.id, user.id) : 0;
  await log(guild, 'kary', opis(k), [
    ui.row('Osoba', kto(user), e('osoba')),
    ui.row('Powód', ui.code(powod), e('info')),
    until ? ui.row('Do Kiedy', `${ui.ts(until, 'f')} ${ui.code(ui.trwanie(ms))}`, e('zegar')) : null,
    n ? ui.row('Ostrzeżenia', ui.code(n), e('uwaga')) : null,
    ui.row('Daje', auto ? ui.code('Bot (kolejne ostrzeżenie)') : `<@${byId}>`, e('tarcza')),
  ], { user, color: ui.KOLORY.err });
  let tekst = ui.fill(TX.done[kind], { id: user.id, n: ui.code(ui.odm(n, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń')), when: until ? ui.ts(until, 'f') : '' });
  if (kind === 'ban' && until) tekst += `\n**Do kiedy:** ${ui.ts(until, 'f')}`;
  // kolejne ostrzeżenie → mocniejsza kara z configu
  const prog = kind === 'warn' && P.auto.find((x) => x.warns === n);
  if (prog) {
    const co = prog.kick ? 'kick' : prog.ban ? 'ban' : 'timeout';
    const w = await daj(guild, user, co, { reason: `${ui.odm(n, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń')}: ${powod}`, ms: (prog.min || 0) * MIN, byId: guild.client.user.id, auto: true });
    tekst += `\n${w.tekst || w.blad}`;
  }
  return { k, tekst };
}
// cofnięcie: wyciszenie i ban schodzą też z Discorda → komunikat
async function cofnij(guild, number, byId) {
  const k = await Punishment.findOneAndUpdate({ guildId: guild.id, number, removedBy: null }, { removedBy: byId }).lean();
  if (!k) return ODP(config.texts.errors.old, 'info');
  if (k.kind === 'timeout') await zdejmijCisze(guild, k.userId, 'Kara cofnięta');
  if (k.kind === 'ban') await guild.bans.remove(k.userId, 'Kara cofnięta').catch(() => {});
  await log(guild, 'kary', 'Cofnięta Kara', [ui.row('Kara', ui.code(opis(k)), e(IKONA[k.kind])), ui.row('Osoba', `<@${k.userId}>`, e('osoba')), ui.row('Cofa', `<@${byId}>`, e('tarcza'))]);
  return ODP(TX.undone);
}
async function zdejmijCisze(guild, userId, powod) {
  const m = await guild.members.fetch(userId).catch(() => null);
  if (!m?.isCommunicationDisabled?.()) return false;
  return m.timeout(null, powod).then(() => true, () => false);
}

// ───────────── KTO KOMU I NA JAK DŁUGO ─────────────
// → powód odmowy albo null (ekipy nie karze nikt o tej samej albo niższej randze)
async function odmowa(ktoRobi, user) {
  if (user.id === ktoRobi.id) return config.texts.errors.self;
  if (user.bot) return 'To jest **bot**.';
  const member = await ktoRobi.guild.members.fetch(user.id).catch(() => null);
  if (!member) return null;
  if (member.id === ktoRobi.guild.ownerId) return TX.cant;
  return ids.isTeam(member) || ids.isAdmin(member) ? team.mozna(ktoRobi, member) : null;
}
// „10m”, „2h”, „7d” → ms; wyciszenie musi mieć czas, a ban bez czasu jest na zawsze
function naIle(kind, txt) {
  if (kind !== 'timeout' && kind !== 'ban') return 0;
  if (!txt) return kind === 'ban' ? 0 : null;
  const ms = ui.czas(txt);
  return ms && (kind === 'ban' || ms <= MAX_CISZY) ? ms : null;
}
// wspólna droga dla komend i okienka z Panelu Administracji
async function ukarz(i, user, kind, { reason, czas }) {
  const ms = naIle(kind, czas);
  if (ms === null) return i.reply(ODP(TX.badTime, 'err'));
  const nie = await odmowa(i.member, user);
  if (nie) return i.reply(ODP(nie, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const w = await daj(i.guild, user, kind, { reason, ms, byId: i.user.id });
  return i.editReply(ui.forReply(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}

// ───────────── HISTORIA OSOBY ─────────────
async function widok(guild, user) {
  const lista = await Punishment.find({ guildId: guild.id, userId: user.id }).sort({ createdAt: -1 }).limit(25).lean();
  const wazne = lista.filter((k) => !k.removedBy);
  const n = await aktywne(guild.id, user.id);
  const wiersz = (k) => ui.li(`${k.removedBy ? '~~' : ''}**${opis(k)}**${k.removedBy ? '~~' : ''} - ${ui.code(ui.tnij(k.reason, 80))} ${ui.ts(k.createdAt, 'd')}`, e(IKONA[k.kind]));
  return ui.panel({
    title: 'Kary',
    blocks: [
      { text: [ui.row('Osoba', kto(user), e('osoba')), ui.row('Aktywne Ostrzeżenia', ui.code(n), e('uwaga'))].join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) },
      lista.length ? lista.slice(0, 12).map(wiersz).join('\n') : ui.quote(TX.clean, e('tak')),
    ],
    rows: wazne.length ? [ui.select('kr:cofnij', 'Cofnij Karę!', wazne.map((k) => ({ label: `${opis(k)}: ${k.reason}`, value: String(k.number) })))] : [],
    ephemeral: true,
  });
}
const RODZAJE = ['warn', 'timeout', 'kick', 'ban'];
const okienko = () =>
  ui.modal('kr:nowaM', 'Daj Karę', [
    { id: 'osoba', label: 'Kto?', type: 'user' },
    { id: 'rodzaj', label: 'Jaka Kara?', type: 'select', options: RODZAJE.map((k, n) => ({ label: TX[k], value: k, emoji: e(IKONA[k]), default: !n })) },
    { id: 'czas', label: 'Na Jak Długo? (Wyciszenie, Ban)', description: 'Przy banie puste = na zawsze', placeholder: 'np. 10m, 2h albo 7d', required: false, max: 12 },
    { id: 'powod', label: 'Powód', placeholder: 'np. spam na czacie', max: 200 },
  ]);

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  if (akcja === 'nowaM') {
    const [id] = ui.osoby(i, 'osoba');
    const user = id && (await i.client.users.fetch(id).catch(() => null));
    if (!user) return i.reply(ODP(config.texts.errors.notHere, 'err'));
    return ukarz(i, user, RODZAJE.includes(ui.wartosc(i, 'rodzaj')) ? ui.wartosc(i, 'rodzaj') : 'warn', { reason: ui.wartosc(i, 'powod'), czas: ui.wartosc(i, 'czas') });
  }
  if (akcja === 'cofnij') {
    const k = await Punishment.findOne({ guildId: i.guildId, number: Number(i.values[0]) || 0 }).lean();
    const user = k && (await i.client.users.fetch(k.userId).catch(() => null));
    if (!user) return i.reply(ODP(config.texts.errors.old, 'info'));
    if (k.userId === i.user.id) return i.reply(ODP(config.texts.errors.self, 'err'));
    await i.deferUpdate();
    const odp = await cofnij(i.guild, k.number, i.user.id);
    await i.editReply(ui.forEdit(await widok(i.guild, user)));
    return i.followUp(odp);
  }
  return null;
}
// ban na czas: po terminie bot sam go zdejmuje
async function tick(guild) {
  for (const k of await Punishment.find({ guildId: guild.id, kind: 'ban', removedBy: null, until: { $ne: null, $lte: new Date() } }).limit(10).lean()) {
    if (!(await Punishment.updateOne({ _id: k._id, removedBy: null }, { removedBy: guild.client.user.id })).modifiedCount) continue;
    const nowszy = await Punishment.exists({ guildId: guild.id, userId: k.userId, kind: 'ban', removedBy: null, $or: [{ until: null }, { until: { $gt: new Date() } }] });
    if (nowszy) continue;
    await guild.bans.remove(k.userId, 'Koniec bana').catch(() => {});
    await log(guild, 'kary', 'Koniec Bana', [ui.row('Osoba', `<@${k.userId}>`, e('osoba')), ui.row('Kara', ui.code(opis(k)), e('mlotek'))]);
  }
}

module.exports = { name: 'kary', prefix: 'kr', handle, tick, daj, ukarz, widok, okienko, zdejmijCisze, cofnij };
