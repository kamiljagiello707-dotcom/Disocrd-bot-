// 💧 Anatrade™︲OSTRZEŻENIA: /ostrzezenie → PV do osoby i log. Każde znika samo po config.warns.expireDays dniach.
// Osoby z serwera: progi z configu karzą same (np. 3 = przerwa 1 h, 7 = wyrzucenie). Zespół: karta na #zmiany-w-ekipie,
// a sprzedawca po config.sellers.maxWarns ostrzeżeniach („3/3”) sam traci rangę i limit („Wyrzucenie Sprzedawcy”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const team = require('./team.js');
const sprzedawcy = require('./sellers.js');
const uslugi = require('../services/sellers.js');
const { Warn } = require('../db/models');
const { KARY } = require('../services/moderacja.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const W = config.warns;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const ostrzezen = (n) => ui.odm(n, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń');
const aktywne = (guildId, userId) => Warn.find({ guildId, userId, active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).lean();

registry.register('warns', async () => {
  const tx = config.texts.warns;
  return ui.staly({ title: tx.title, blocks: [ui.zaczepka(tx, 'uwaga')], rows: [ui.buttons(ui.button('wr:moje', 'Moje Ostrzeżenia', e('uwaga')))], banner: 'warns', footer: 'Ostrzeżenia' });
});

// → { liczba, kara } (kara = co bot zrobił sam, null = nic)
async function dodaj(guild, member, modId, reason) {
  const { user } = member;
  const zespol = ids.isTeam(member);
  const sprzedaje = zespol && (await uslugi.aktywny(guild.id, user.id));
  const max = sprzedaje ? config.sellers.maxWarns : 0;
  const w = await Warn.create({ guildId: guild.id, userId: user.id, modId, kind: zespol ? 'zespol' : 'serwer', reason, expiresAt: new Date(Date.now() + W.expireDays * DZIEN) });
  const liczba = (await aktywne(guild.id, user.id)).length;
  const prog = zespol ? null : W.punish.find((p) => p.at === liczba);
  const kara = prog && KARY[prog.action];
  const ms = (prog?.minutes || 0) * 60 * 1000;
  const da = kara?.moze(member);
  const ile = ui.code(max ? `${liczba}/${max}` : liczba);
  const wiersze = [ui.row('Powód', ui.code(reason), e('olowek')), ui.row('Ostrzeżenia', ile, e('uwaga')), ui.row('Ważne Do', ui.ts(w.expiresAt, 'D'), e('zegar'))];
  const wierszKary = kara ? ui.row('Kara', ui.code(kara.opis(ms)), e('mlotek')) : null;
  // PV przed karą – po wyrzuceniu z serwera bot już by nie napisał
  await user.send(ui.panel({ title: 'Ostrzeżenie', small: true, blocks: [[...wiersze, da ? wierszKary : null].filter(Boolean).join('\n')], footer: 'Ostrzeżenia' })).catch(() => {});
  const ok = da && (await kara.zrob(member, `${ostrzezen(liczba)}: ${reason}`.slice(0, 500), ms).then(() => true, () => false));
  if (zespol) await team.karta(guild, { tytul: 'Ostrzeżenie', byId: modId, osoba: user, kogo: sprzedaje ? 'Sprzedawca' : 'Osoba', wiersze: [['Powód', ui.code(reason), 'olowek'], ['Ostrzeżenia', ile, 'uwaga']] });
  await log(guild, 'kary', 'Nowe Ostrzeżenie', [ui.row('Osoba', kto(user), e('osoba')), ...wiersze, wierszKary, kara && !ok ? ui.row('Uwaga', ui.code('Bot nie ma uprawnień do tej kary'), e('uwaga')) : null, ui.row('Daje', `<@${modId}>`, e('korona'))], { user, color: ui.KOLORY.err });
  if (max && liczba >= max) {
    await sprzedawcy.usun(guild, user.id, { byId: modId, powod: ostrzezen(liczba) });
    return { liczba, kara: 'Koniec współpracy' };
  }
  return { liczba, kara: ok ? kara.opis(ms) : null };
}

// ───────────── LISTA OSOBY ─────────────
async function widok(guild, userId, zdejmowanie = false) {
  const lista = await aktywne(guild.id, userId);
  const user = await guild.client.users.fetch(userId).catch(() => null);
  return ui.panel({
    title: 'Ostrzeżenia',
    blocks: [{ text: [zdejmowanie ? `${ui.row('Osoba', `<@${userId}>`, e('osoba'))}\n` : null, lista.length ? lista.map((w) => ui.li(`**${ui.clean(w.reason)}** - znika ${ui.ts(w.expiresAt)}`, e('uwaga'))).join('\n') : ui.quote('**Czysto!** Nie ma tu żadnych __ostrzeżeń__.', e('tak'))].filter(Boolean).join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: zdejmowanie && lista.length ? [ui.select('wr:del', 'Wybierz ostrzeżenie do zdjęcia...', lista.slice(0, 25).map((w) => ({ label: ui.tnij(w.reason, 90), value: String(w._id), emoji: e('uwaga') })))] : [],
    ephemeral: true,
    footer: 'Ostrzeżenia',
  });
}
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'moje') return i.reply(await widok(i.guild, i.user.id));
  if (akcja === 'del') {
    if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
    const stare = await Warn.findOne({ _id: i.values[0], guildId: i.guildId }).lean();
    if (stare?.kind === 'zespol' && !ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    await i.deferUpdate();
    const w = await Warn.findOneAndUpdate({ _id: i.values[0], guildId: i.guildId, active: true }, { active: false, removedBy: i.user.id }, { new: true }).lean();
    if (!stare) return i.followUp(ODP('Tego ostrzeżenia **już nie ma**.', 'info'));
    await i.editReply(ui.forEdit(await widok(i.guild, stare.userId, true)));
    if (!w) return i.followUp(ODP('Tego ostrzeżenia **już nie ma**.', 'info'));
    const user = await i.client.users.fetch(w.userId).catch(() => null);
    const powod = ui.row('Za Co Było', ui.code(w.reason), e('info'));
    if (user) {
      await user.send(ui.panel({ title: 'Zdjęte Ostrzeżenie', small: true, blocks: [powod], footer: 'Ostrzeżenia' })).catch(() => {});
      if (w.kind === 'zespol') await team.karta(i.guild, { tytul: 'Zdjęte Ostrzeżenie', byId: i.user.id, osoba: user, kogo: (await uslugi.aktywny(i.guildId, user.id)) ? 'Sprzedawca' : 'Osoba', wiersze: [['Za Co Było', ui.code(w.reason), 'olowek']] });
    }
    await log(i.guild, 'kary', 'Zdjęte Ostrzeżenie', [ui.row('Osoba', user ? kto(user) : `<@${w.userId}>`, e('osoba')), powod, ui.row('Zdejmuje', `<@${i.user.id}>`, e('korona'))], { user, color: ui.KOLORY.ok });
    return i.followUp(ODP('**Ostrzeżenie** jest już __zdjęte__.'));
  }
  return null;
}

// /ostrzezenie dodaj | lista
async function zKomendy(i) {
  if (i.options.getSubcommand() === 'lista') return i.reply(await widok(i.guild, i.options.getUser('osoba').id, true));
  const member = i.options.getMember('osoba');
  const odmowa = team.mozna(i.member, member) || (ids.isTeam(member) && !ids.isAdmin(i.member) ? config.texts.errors.noAdmin : null);
  if (odmowa) return i.reply(ODP(odmowa, 'err'));
  const powod = ui.clean(i.options.getString('powod'));
  if (!powod) return i.reply(ODP('**Wpisz** powód.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const { liczba, kara } = await dodaj(i.guild, member, i.user.id, powod);
  return i.editReply(ui.forEdit(ODP(`<@${member.id}> ma teraz ${ui.code(ostrzezen(liczba))}.${kara ? ` Leci też kara: ${ui.code(kara)}.` : ''}`)));
}

const tick = (guild) => Warn.updateMany({ guildId: guild.id, active: true, expiresAt: { $lte: new Date() } }, { active: false });
// ktoś napisał na #ostrzeżenia → panel wraca na dół
async function messageCreate(msg) {
  if (msg.guild && !msg.author.bot && msg.channelId === ids.channelId(msg.guild.id, 'warns')) sticky.poWiadomosci(msg.channel, 'warns');
}

module.exports = { name: 'ostrzeżenia', prefix: 'wr', handle, tick, events: { messageCreate }, aktywne, dodaj, widok, zKomendy };
