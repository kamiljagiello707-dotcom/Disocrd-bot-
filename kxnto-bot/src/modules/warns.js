// 💙 kxnto™︲OSTRZEŻENIA: zespół daje warny członkom serwera (Panel Admina albo /warn), każdy wygasa po X dniach,
// progi z configu same karzą (np. 3 = przerwa 1 h, 5 = 24 h, 7 = kick). Osoba dostaje PV, wszystko leci na logi kar.
// Ostrzeżenia SPRZEDAWCÓW (3/3 = koniec współpracy) są osobno – modules/team.js.
const { ModalBuilder, LabelBuilder, UserSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Warn } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const W = config.warns;
const DZIEN = 24 * 60 * 60 * 1000;

const aktywne = (guildId, userId) => Warn.find({ guildId, userId, kind: 'serwer', active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).lean();

async function dodaj(guild, user, modId, reason) {
  const warn = await Warn.create({ guildId: guild.id, userId: user.id, modId, reason: ui.tnij(reason, 300), expiresAt: new Date(Date.now() + W.expireDays * DZIEN) });
  const liczba = (await aktywne(guild.id, user.id)).length;
  const prog = W.punish.find((p) => p.at === liczba);
  let kara = 'Brak';
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (prog && member) {
    if (prog.action === 'timeout' && member.moderatable) kara = await member.timeout(prog.minutes * 60 * 1000, `${liczba} ostrzeżeń`).then(() => `Przerwa ${prog.minutes >= 60 ? `${prog.minutes / 60} h` : `${prog.minutes} min`}`).catch(() => 'Nie udało się');
    if (prog.action === 'kick' && member.kickable) kara = await member.kick(`${liczba} ostrzeżeń`).then(() => 'Wyrzucenie').catch(() => 'Nie udało się');
    if (prog.action === 'ban' && member.bannable) kara = await member.ban({ reason: `${liczba} ostrzeżeń` }).then(() => 'Ban').catch(() => 'Nie udało się');
  }
  const blok = [ui.row('Powód', ui.code(reason)), ui.row('Masz Już', ui.code(ui.odm(liczba, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń'))), kara === 'Brak' ? null : ui.row('Kara', ui.code(kara))].filter(Boolean);
  await user.send(ui.panel({ title: 'Ostrzeżenie', small: true, blocks: [ui.quote(`**Dostałeś ostrzeżenie** na ${ui.marka()}! Trzymaj się __regulaminu__!`, e('warn')), blok.join('\n')], footer: 'Ostrzeżenia' })).catch(() => {});
  await log(guild, 'kary', 'Nowe Ostrzeżenie', [ui.row('Osoba', kto(user)), ui.row('Dał', `<@${modId}>`), ...blok, ui.row('Wygasa', ui.ts(warn.expiresAt))], { user });
  return { warn, liczba, kara };
}

async function zdejmij(guild, warnId, byId) {
  const w = await Warn.findOneAndUpdate({ _id: warnId, guildId: guild.id, kind: 'serwer', active: true }, { active: false, removedBy: byId }, { new: true }).catch(() => null);
  if (w) await log(guild, 'kary', 'Zdjęte Ostrzeżenie', [ui.row('Osoba', `<@${w.userId}>`), ui.row('Powód Warna', ui.code(w.reason)), ui.row('Zdjął', `<@${byId}>`)]);
  return w;
}

// widok ostrzeżeń osoby (prywatnie) + menu do zdejmowania
async function widok(guild, userId) {
  const lista = await aktywne(guild.id, userId);
  const linie = lista.map((w, n) => ui.li(`${ui.code(`#${n + 1}`)} ${ui.code(ui.tnij(w.reason, 80))} - <@${w.modId}> ${ui.ts(w.createdAt)} ${ui.code('wygasa')} ${ui.ts(w.expiresAt)}`));
  return ui.panel({
    title: 'Ostrzeżenia',
    blocks: [[ui.row('Osoba', `<@${userId}>`), ui.row('Aktywne', ui.code(lista.length)), '', ...(linie.length ? linie : [ui.quote('**Czysto!** Zero aktywnych ostrzeżeń.', e('ok'))])].join('\n')],
    rows: lista.length ? [ui.select('ow:zdejmij', 'Wybierz ostrzeżenie do zdjęcia...', lista.slice(0, 25).map((w, n) => ({ label: `#${n + 1} ${ui.tnij(w.reason, 80)}`, value: String(w._id), emoji: e('warn') })))] : [],
    ephemeral: true,
    footer: 'Ostrzeżenia',
  });
}

const modalOsoba = (id, tytul, zPowodem) => {
  const m = new ModalBuilder().setCustomId(id).setTitle(tytul);
  m.addLabelComponents(new LabelBuilder().setLabel('Osoba').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMaxValues(1)));
  if (zPowodem) m.addLabelComponents(new LabelBuilder().setLabel('Powód').setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setMaxLength(300).setPlaceholder('Za co ostrzeżenie?')));
  return m;
};

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
  if (akcja === 'dodaj') return i.showModal(modalOsoba('ow:dodajM', 'Daj Ostrzeżenie', true));
  if (akcja === 'lista') return i.showModal(modalOsoba('ow:listaM', 'Ostrzeżenia Osoby', false));
  if (akcja === 'dodajM') {
    const u = i.fields.getSelectedUsers('osoba')?.first();
    if (!u || u.bot) return i.reply(ui.notice('Wybierz **osobę** (nie bota)!', 'err'));
    const { liczba, kara } = await dodaj(i.guild, u, i.user.id, ui.wartosc(i, 'powod'));
    return i.reply(ui.notice(`**Ostrzeżenie dla** <@${u.id}> ${kara === 'Brak' ? '!' : ` - ${ui.code(kara)}!`}`, 'ok', 'Ostrzeżenie'));
  }
  if (akcja === 'listaM') {
    const u = i.fields.getSelectedUsers('osoba')?.first();
    if (!u) return i.reply(ui.notice('Wybierz **osobę**!', 'err'));
    return i.reply(await widok(i.guild, u.id));
  }
  if (akcja === 'zdejmij') {
    if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const w = await zdejmij(i.guild, i.values[0], i.user.id);
    if (!w) return i.update(ui.forEdit(ui.notice('To ostrzeżenie jest **już zdjęte**.', 'err')));
    return i.update(ui.forEdit(await widok(i.guild, w.userId)));
  }
  return null;
}

// wygasłe ostrzeżenia znikają same
async function tick(guild) {
  await Warn.updateMany({ guildId: guild.id, kind: 'serwer', active: true, expiresAt: { $lte: new Date() } }, { active: false });
}

module.exports = { name: 'ostrzezenia', prefix: 'ow', handle, tick, dodaj, zdejmij, aktywne, widok };
