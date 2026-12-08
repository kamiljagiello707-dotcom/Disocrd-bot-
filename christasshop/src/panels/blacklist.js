// 🎄 ChristasShop ˈ BLACKLISTA – administracja dodaje osobę (Panel Zarządzania → Blacklista) → karta na #blacklista
// (awatar, ID, data dodania, powód, „wystawione przez”), rola Blacklista, blokada ticketów i legit checków.
// Pod kartą: Usuń blacklistę (administracja) • Odwołaj się (tylko ta osoba → ticket Odwołanie).
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const { log } = require('../logs.js');

const T = () => config.texts.blacklist;
const B = () => db.load('blacklist');
const zapisz = () => db.save('blacklist');

function buildKarta(uid, w) {
  const dane = [
    ui.row(ui.e('user'), 'Użytkownik', `<@${uid}>`),
    ui.row(ui.e('hammer'), 'ID', ui.code(uid)),
    ui.row(ui.e('calendar'), 'Data Dodania', ui.ts(w.at, 'F')),
    ui.row(ui.e('pencil'), 'Powód', ui.code(w.reason)),
  ].join('\n');
  return ui.panel({
    title: T().title,
    blocks: [w.avatar ? { text: dane, thumbnail: w.avatar } : dane],
    rows: [ui.buttons(ui.button(`bl:remove:${uid}`, T().remove, ui.e('no'))), ui.buttons(ui.button(`bl:appeal:${uid}`, T().appeal, ui.e('hammer')))],
    banner: 'blacklista',
    footerExtra: w.byName ? `wystawione przez ${w.byName}` : null,
  });
}

const czy = (uid) => Boolean(B().list[uid]);

async function dodaj(guild, user, reason, by) {
  const b = B();
  const stary = b.list[user.id];
  const w = { reason: String(reason || 'brak powodu').slice(0, 200), by: by.id, byName: by.username, at: ui.now(), avatar: user.displayAvatarURL?.({ extension: 'png', size: 256 }) || null };
  b.list[user.id] = w;
  zapisz();
  // stara karta (ponowne dodanie) znika, nowa idzie na kanał
  if (stary?.messageId) await usunKarte(guild, stary);
  const ch = ids.channelId('blacklist') && (await guild.channels.fetch(ids.channelId('blacklist')).catch(() => null));
  if (ch) {
    const msg = await ch.send(buildKarta(user.id, w)).catch((e) => console.error('⚠️ Blacklista:', e.message));
    if (msg) Object.assign(w, { channelId: ch.id, messageId: msg.id });
    zapisz();
  }
  const rola = ids.roleId('blacklist');
  if (rola) await guild.members.fetch(user.id).then((m) => m.roles.add(rola, `Blacklista: ${w.reason}`)).catch(() => {});
  await log(guild, 'Blacklista - Dodano', [ui.row(ui.e('user'), 'Osoba', `<@${user.id}> ${ui.code(user.id)}`), ui.row(ui.e('pencil'), 'Powód', ui.code(w.reason)), ui.row(ui.e('hammer'), 'Dodał', `<@${by.id}>`)]);
  return w;
}

async function usunKarte(guild, w) {
  const ch = w.channelId && (await guild.channels.fetch(w.channelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(w.messageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
}

async function usun(guild, uid, by) {
  const w = B().list[uid];
  if (!w) return false;
  delete B().list[uid];
  zapisz();
  await usunKarte(guild, w);
  const rola = ids.roleId('blacklist');
  if (rola) await guild.members.fetch(uid).then((m) => m.roles.remove(rola, 'Blacklista zdjęta')).catch(() => {});
  await log(guild, 'Blacklista - Usunięto', [ui.row(ui.e('user'), 'Osoba', `<@${uid}> ${ui.code(uid)}`), ui.row(ui.e('pencil'), 'Powód Był', ui.code(w.reason)), ui.row(ui.e('ok'), 'Zdjął', `<@${by.id}>`)]);
  return true;
}

// po wejściu na serwer – osoba z blacklisty od razu dostaje rolę z powrotem
async function onJoin(member) {
  const rola = ids.roleId('blacklist');
  if (rola && czy(member.id)) await member.roles.add(rola, 'Blacklista (powrót na serwer)').catch(() => {});
}

// sprzątanie po restarcie: karty, których już nie ma na kanale → wyślij ponownie
async function napraw(guild) {
  const ch = ids.channelId('blacklist') && (await guild.channels.fetch(ids.channelId('blacklist')).catch(() => null));
  if (!ch) return;
  for (const [uid, w] of Object.entries(B().list)) {
    const msg = w.messageId && w.channelId === ch.id && (await ch.messages.fetch(w.messageId).catch(() => null));
    if (msg) continue;
    const nowa = await ch.send(buildKarta(uid, w)).catch(() => null);
    if (nowa) Object.assign(w, { channelId: ch.id, messageId: nowa.id });
  }
  zapisz();
}

async function handle(interaction) {
  const [, akcja, uid] = interaction.customId.split(':');
  if (akcja === 'remove') {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const ok = await usun(interaction.guild, uid, interaction.user);
    return interaction.editReply(ui.forEdit(ui.notice(ok ? ui.fill(T().removed, { user: `<@${uid}>` }) : 'Tej osoby **już nie ma** na blackliście.', ok ? 'ok' : 'info')));
  }
  if (akcja === 'appeal') {
    if (interaction.user.id !== uid) return interaction.reply(ui.notice(T().notYou, 'err'));
    return require('./tickets.js').openTicketModal(interaction, 'odwolanie');
  }
  return null;
}

module.exports = { buildKarta, czy, dodaj, usun, onJoin, napraw, handle };
