// 💧 FastBuy™︲OSTRZEŻENIA CZŁONKÓW: obsługa daje je przez /warn albo Admin Panel, każde wygasa po X dniach,
// a progi z configu same karzą (np. 3 = przerwa 1 h, 5 = 24 h, 7 = kick). Osoba dostaje PV, wszystko leci na logi.
// Ostrzeżenia ZESPOŁU (3/3 = koniec współpracy) są osobno – modules/team.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Warn } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const W = config.warns;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Warnings');
const aktywne = (guildId, userId) => Warn.find({ guildId, userId, kind: 'server', active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).lean();

// kara za próg → opis („Timeout 1 h”) albo null, gdy nie ma progu
async function ukarz(member, liczba) {
  const p = W.punish.find((x) => x.at === liczba);
  if (!p || !member) return null;
  const powod = `${liczba} warnings`;
  const RUCHY = {
    timeout: [member.moderatable, () => member.timeout(p.minutes * 60 * 1000, powod), `Timeout ${p.minutes >= 60 ? `${p.minutes / 60} h` : `${p.minutes} min`}`],
    kick: [member.kickable, () => member.kick(powod), 'Kick'],
    ban: [member.bannable, () => member.ban({ reason: powod }), 'Ban'],
  };
  const [moge, zrob, opis] = RUCHY[p.action];
  return moge ? zrob().then(() => opis).catch(() => `${opis} (failed)`) : `${opis} (missing permission)`;
}
async function dodaj(guild, user, modId, reason) {
  const warn = await Warn.create({ guildId: guild.id, userId: user.id, modId, reason: ui.tnij(reason, 300), expiresAt: new Date(Date.now() + W.expireDays * DZIEN) });
  const liczba = (await aktywne(guild.id, user.id)).length;
  const p = W.punish.find((x) => x.at === liczba);
  const dane = [ui.row('Reason', ui.code(reason)), ui.row('Active Warnings', ui.code(liczba))];
  // PV przed karą – po kicku bot już nie napisze
  await user.send(ui.panel({ title: 'Warning', small: true, blocks: [ui.zaczepka({ body: `**You have received** a __warning__ on ${ui.marka()}.` }, 'warn', ...dane)], footer: 'Warnings' })).catch(() => {});
  const kara = p ? await ukarz(await guild.members.fetch(user.id).catch(() => null), liczba) : null;
  await log(guild, 'kary', 'Warning Issued', [ui.row('Member', kto(user)), ...dane, kara ? ui.row('Punishment', ui.code(kara)) : null, ui.row('Expires', ui.ts(warn.expiresAt, 'D')), ui.row('Issued By', `<@${modId}>`)], { user });
  return { liczba, kara };
}

// widok ostrzeżeń osoby (prywatnie) + menu do zdejmowania
async function widok(guild, userId) {
  const lista = await aktywne(guild.id, userId);
  return ui.panel({
    title: 'Warnings',
    blocks: [[ui.row('Member', `<@${userId}>`, e('user')), '', ...(lista.length ? lista.map((w, n) => ui.li(`${ui.code(`${n + 1}.`)} ${ui.code(ui.tnij(w.reason, 80))} <@${w.modId}> ${ui.ts(w.createdAt, 'D')}`)) : [ui.quote('This member has **no** active __warnings__.', e('ok'))])].join('\n')],
    rows: lista.length ? [ui.select('wr:del', 'Select a warning to remove...', lista.map((w, n) => ({ label: `${n + 1}. ${w.reason}`, value: String(w._id) })))] : [],
    ephemeral: true,
  });
}
const menu = () =>
  ui.panel({
    title: 'Member Warnings',
    blocks: [ui.zaczepka({ body: '**Has a member** broken the __rules__?', cta: '**Click** a button __**below**__ to **continue**.' }, 'warn')],
    rows: [ui.buttons(ui.button('wr:add', 'Issue A Warning', e('warn')), ui.button('wr:list', 'View Warnings', e('search')))],
    ephemeral: true,
  });

const OSOBA = { id: 'user', label: 'Member', type: 'user', maxValues: 1 };
// kogo nie wolno ostrzec → powód (wspólne dla okienka i /warn)
async function wystaw(i, userId, reason) {
  if (!ids.isStaff(i.member)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  const member = userId && (await i.guild.members.fetch(userId).catch(() => null));
  if (!member || member.user.bot) return i.reply(ODP('Please select a **member** of this __server__.', 'err'));
  if (ids.isStaff(member)) return i.reply(ODP('Staff members receive **team warnings** in the __Admin Panel__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const { liczba, kara } = await dodaj(i.guild, member.user, i.user.id, ui.clean(reason));
  return i.editReply(ui.forEdit(ODP(`<@${userId}> has received a **warning**. Active: ${ui.code(liczba)}${kara ? ` ${ui.code(kara)}` : ''}`)));
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isStaff(i.member)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (akcja === 'add') return i.showModal(ui.modal('wr:addM', 'Issue A Warning', [OSOBA, { id: 'reason', label: 'Reason', style: 'paragraph', placeholder: 'e.g. Spam on the chat channel', max: 300 }]));
  if (akcja === 'list') return i.showModal(ui.modal('wr:listM', 'View Warnings', [OSOBA]));
  if (akcja === 'addM') return wystaw(i, ui.osoby(i, 'user')[0], ui.wartosc(i, 'reason'));
  if (akcja === 'listM') return i.reply(await widok(i.guild, ui.osoby(i, 'user')[0]));
  if (akcja === 'del') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const w = await Warn.findOneAndUpdate({ _id: i.values[0], guildId: i.guildId, kind: 'server', active: true }, { active: false, removedBy: i.user.id }, { new: true });
    if (!w) return i.update(ui.forEdit(ODP('This warning has **already been removed**.', 'err')));
    await i.update(ui.forEdit(await widok(i.guild, w.userId)));
    return log(i.guild, 'kary', 'Warning Removed', [ui.row('Member', `<@${w.userId}>`), ui.row('Reason', ui.code(w.reason)), ui.row('Removed By', `<@${i.user.id}>`)]);
  }
  return null;
}

// wygasłe ostrzeżenia (członków i zespołu) znikają same
async function tick(guild) {
  await Warn.updateMany({ guildId: guild.id, active: true, expiresAt: { $lte: new Date() } }, { active: false });
}

module.exports = { name: 'ostrzeżenia', prefix: 'wr', handle, tick, menu, widok, wystaw };
