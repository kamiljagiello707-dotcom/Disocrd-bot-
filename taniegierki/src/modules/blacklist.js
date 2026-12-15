// 🎮 TanieGierki︲BLACK LISTA: karta każdej osoby na kanale (awatar, powód, dowód, kto dodał), panel „Sprawdź Osobę” zawsze na dole,
// osoba z listy nie przejdzie weryfikacji ani nie otworzy ticketu, a po wejściu na serwer dostaje bana / kicka / rangę (config).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const { Blacklist } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const SNOW = /^\d{17,20}$/;

const czyNaLiscie = async (guildId, userId) => Boolean(guildId && userId && (await Blacklist.exists({ guildId, userId })));

// ───────────── PANEL ─────────────
async function panelBlacklisty(guild) {
  const ile = await Blacklist.countDocuments({ guildId: guild.id });
  return ui.panel({
    title: 'Black Lista',
    blocks: [
      [
        ui.quote(`**Zanim pohandlujesz** z kimś __poza sklepem__ - **sprawdź**, czy nie ma go na naszej **__Black Liście__**!`, e('ban')),
        '',
        ui.row('Osób Na Liście', ui.code(ile)),
        '',
        ui.cta(`**Kliknij** przycisk __**poniżej**__ i wpisz ID albo nick. Ktoś Cię oszukał? Zgłoś go na ${ids.channelMention(guild.id, 'scam', 'zgłoś oszusta')}!`),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('bl:spr', 'Sprawdź Osobę', e('search')))],
    banner: 'blacklista',
    footer: 'Black Lista',
  });
}
registry.register('blacklist', panelBlacklisty);

async function karta(guild, b) {
  const user = await guild.client.users.fetch(b.userId).catch(() => null);
  return ui.panel({
    title: 'Black Lista',
    small: true,
    blocks: [
      {
        text: [
          ui.row('Osoba', `<@${b.userId}> ${ui.code(b.tag || user?.username || '—')}`),
          ui.row('ID', ui.code(b.userId)),
          ui.row('Powód', ui.code(b.reason)),
          b.proof ? ui.row('Dowód', b.proof.startsWith('http') ? b.proof : ui.code(b.proof)) : null,
          ui.row('Źródło', ui.code(b.source === 'oszust' ? 'Zgłoszenie oszusta' : 'Administracja')),
          ui.row('Dodano', ui.ts(b.createdAt || new Date())),
        ]
          .filter(Boolean)
          .join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    footer: 'Black Lista',
  });
}

// kara dla osoby z listy (przy dodaniu, gdy jest na serwerze, i przy wejściu)
async function ukarz(guild, userId, powod) {
  const akcja = config.blacklist.onJoin;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member || ids.isAdmin(member)) return 'brak';
  if (akcja === 'ban') return member.ban({ reason: `Black lista: ${powod}`.slice(0, 500) }).then(() => 'ban').catch(() => 'błąd');
  if (akcja === 'kick') return member.kick(`Black lista: ${powod}`.slice(0, 500)).then(() => 'kick').catch(() => 'błąd');
  if (akcja === 'role') {
    const rola = ids.roleId(guild.id, 'blacklisted');
    return rola ? member.roles.add(rola, 'Black lista').then(() => 'ranga').catch(() => 'błąd') : 'brak';
  }
  return 'nic';
}

async function dodaj(guild, { userId, tag = '', reason, proof = '', addedBy, source = 'admin' }) {
  if (!SNOW.test(String(userId))) throw new Error('Złe ID');
  const user = await guild.client.users.fetch(userId).catch(() => null);
  const b = await Blacklist.findOneAndUpdate(
    { guildId: guild.id, userId },
    { $set: { tag: tag || user?.username || '', reason, proof, addedBy, source } },
    { upsert: true, new: true, runValidators: true },
  );
  const id = ids.channelId(guild.id, 'blacklist');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    const stara = b.messageId && (await ch.messages.fetch(b.messageId).catch(() => null));
    const msg = stara ? await stara.edit(ui.forEdit(await karta(guild, b))) : await ch.send(await karta(guild, b));
    if (!stara) await Blacklist.updateOne({ _id: b._id }, { messageId: msg.id });
    sticky.poWiadomosci(ch, 'blacklist', 1500);
  }
  const kara = await ukarz(guild, userId, reason);
  registry.refreshSoon(guild, 'blacklist');
  await log(guild, 'kary', 'Dodano Na Black Listę', [ui.row('Osoba', kto(user || { id: userId, tag })), ui.row('Powód', ui.code(reason)), proof ? ui.row('Dowód', ui.code(proof)) : null, ui.row('Dodał', `<@${addedBy}>`), ui.row('Akcja', ui.code(kara))], { user });
  return b;
}

async function usun(guild, userId, byId) {
  const b = await Blacklist.findOneAndDelete({ guildId: guild.id, userId });
  if (!b) return null;
  const id = ids.channelId(guild.id, 'blacklist');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch && b.messageId) await (await ch.messages.fetch(b.messageId).catch(() => null))?.delete().catch(() => {});
  const rola = ids.roleId(guild.id, 'blacklisted');
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member && rola) await member.roles.remove(rola, 'Zdjęty z black listy').catch(() => {});
  if (config.blacklist.onJoin === 'ban') await guild.bans.remove(userId, 'Zdjęty z black listy').catch(() => {});
  registry.refreshSoon(guild, 'blacklist');
  await log(guild, 'kary', 'Usunięto Z Black Listy', [ui.row('Osoba', `<@${userId}> ${ui.code(b.tag || userId)}`), ui.row('Usunął', `<@${byId}>`)]);
  return b;
}

// wyszukaj po ID, wzmiance albo nicku
async function znajdz(guildId, fraza) {
  const id = String(fraza || '').replace(/[<@!>]/g, '').trim();
  if (SNOW.test(id)) return Blacklist.findOne({ guildId, userId: id }).lean();
  const re = new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  return Blacklist.findOne({ guildId, tag: re }).lean();
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'spr') return i.showModal(ui.modal('bl:sprM', 'Sprawdź Osobę', [{ id: 'kto', label: 'ID albo nick osoby', placeholder: 'np. 123456789012345678 albo nick', max: 40 }]));
  if (akcja === 'sprM') {
    const fraza = ui.wartosc(i, 'kto');
    const b = await znajdz(i.guildId, fraza);
    if (!b) return i.reply(ui.notice(`${ui.code(fraza)} **nie ma** na naszej __Black Liście__. Mimo to - przy handlu **zawsze** bierz __middlemana__!`, 'ok', 'Black Lista'));
    return i.reply(
      ui.panel({
        title: 'Uwaga - Black Lista',
        blocks: [[ui.quote(`**Ta osoba jest** na naszej __Black Liście__ - **nie handluj** z nią!`, e('ban')), '', ui.row('Osoba', `<@${b.userId}> ${ui.code(b.tag || '—')}`), ui.row('Powód', ui.code(b.reason)), ui.row('Dodano', ui.ts(b.createdAt))].join('\n')],
        ephemeral: true,
        color: ui.KOLORY.err,
        footer: 'Black Lista',
      }),
    );
  }
  return null;
}

// ───────────── WEJŚCIE NA SERWER ─────────────
async function guildMemberAdd(member) {
  const b = await Blacklist.findOne({ guildId: member.guild.id, userId: member.id }).lean();
  if (!b) return;
  const kara = await ukarz(member.guild, member.id, b.reason);
  await log(member.guild, 'kary', 'Black Lista - Wejście', [ui.row('Osoba', kto(member.user)), ui.row('Powód', ui.code(b.reason)), ui.row('Akcja', ui.code(kara))], { user: member.user });
}

module.exports = { name: 'blacklista', prefix: 'bl', handle, events: { guildMemberAdd }, czyNaLiscie, dodaj, usun, znajdz };
