// 🐼 PandaShop︲BLACK LISTA i OSZUŚCI (1:1 jak BearShop): /blacklista i /dodaj-oszusta → karta na #blacklista / #oszusci
// (Ping, Użytkownik, ID, Data Dodania, Powód, Dowody + awatar), pod nią jeden pod drugim „Usuń Blacklistę / Usuń Oszusta”
// i „Sprawdź Dodane Dowody”. Dowody bot wgrywa na #proofy (linki nie wygasają). Panel „Sprawdź Osobę” zawsze na dole kanału.
// Osoba z listy nie przejdzie weryfikacji ani nie otworzy ticketu; po wejściu na serwer dostaje karę z configu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const proofy = require('../services/proofy.js');
const { Blacklist } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const SNOW = /^\d{17,20}$/;
const RODZAJ = {
  blacklist: { nazwa: 'Blacklista', lista: 'Black Liście', kanal: 'blacklist', panel: 'blacklist', usun: 'Usuń Blacklistę', ikona: 'ban', rola: 'blacklisted' },
  oszust: { nazwa: 'Oszust', lista: 'liście Oszustów', kanal: 'scam', panel: 'scam', usun: 'Usuń Oszusta', ikona: 'warn', rola: 'scammer' },
};

// czy osoba jest na którejkolwiek liście (blokuje tickety, weryfikację, drop)
const czyNaLiscie = async (guildId, userId) => Boolean(guildId && userId && (await Blacklist.exists({ guildId, userId })));

// ───────────── PANEL „SPRAWDŹ OSOBĘ” (na dole #blacklista i #oszusci) ─────────────
async function panelListy(guild, kind) {
  const R = RODZAJ[kind];
  const ile = await Blacklist.countDocuments({ guildId: guild.id, kind });
  const tekst =
    kind === 'blacklist'
      ? `**Zanim pohandlujesz** z kimś __poza sklepem__ - **sprawdź**, czy nie ma go na naszej **__Black Liście__**!`
      : `**Ktoś Cię oszukał** przy handlu? **Zgłoś go** - sprawdzimy dowody i wrzucimy go __tutaj__, żeby **nikt więcej** się nie nabrał!`;
  return ui.panel({
    title: kind === 'blacklist' ? 'Black Lista' : 'Oszuści',
    blocks: [[ui.quote(tekst, e(R.ikona)), '', ui.row(kind === 'blacklist' ? 'Osób Na Liście' : 'Oszustów Na Liście', ui.code(ile)), '', ui.cta('**Kliknij** przycisk __**poniżej**__ i wpisz ID albo nick!')].join('\n')],
    rows: [ui.buttons(ui.button('bl:spr', 'Sprawdź Osobę', e('search')), kind === 'oszust' ? ui.button('os:zglos', 'Zgłoś Oszusta', e('warn')) : null)],
    banner: kind === 'blacklist' ? 'blacklista' : 'oszusci',
    footer: R.nazwa,
  });
}
registry.register('blacklist', (g) => panelListy(g, 'blacklist'));
registry.register('scam', (g) => panelListy(g, 'oszust'));

// ───────────── KARTA (1:1 BearShop) ─────────────
async function karta(guild, b) {
  const R = RODZAJ[b.kind] || RODZAJ.blacklist;
  const user = await guild.client.users.fetch(b.userId).catch(() => null);
  const tekst = [
    ui.row('Ping', `<@${b.userId}>`),
    ui.row('Użytkownik', ui.code(b.tag || user?.username || '—')),
    ui.row('ID', ui.code(b.userId)),
    ui.row('Data Dodania', ui.ts(b.createdAt || new Date(), 'f')),
    ui.row('Powód', ui.code(b.reason)),
    ui.row('Dowody', ui.code(b.hasProof && b.proofs?.length ? 'Tak' : 'Nie')),
  ].join('\n');
  return ui.panel({
    title: R.nazwa,
    blocks: [{ text: tekst, thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: ui.stack(
      ui.button(`bl:usun:${b.kind}:${b.userId}`, R.usun, e('no')),
      b.hasProof && b.proofs?.length ? ui.button(`bl:dowody:${b.kind}:${b.userId}`, 'Sprawdź Dodane Dowody', e('search')) : null,
    ),
    footer: `${R.nazwa} | Wystawione przez: ${b.addedByTag || 'Administracja'}`,
  });
}

// kara dla osoby z listy (przy dodaniu, gdy jest na serwerze, i przy wejściu)
async function ukarz(guild, b) {
  const member = await guild.members.fetch(b.userId).catch(() => null);
  if (!member || ids.isAdmin(member)) return 'brak';
  if (b.kind === 'oszust') {
    const rola = config.scam?.role !== false && ids.roleId(guild.id, 'scammer');
    return rola ? member.roles.add(rola, 'Oszust').then(() => 'ranga Oszust').catch(() => 'błąd') : 'nic';
  }
  const akcja = config.blacklist.onJoin;
  if (akcja === 'ban') return member.ban({ reason: `Black lista: ${b.reason}`.slice(0, 500) }).then(() => 'ban').catch(() => 'błąd');
  if (akcja === 'kick') return member.kick(`Black lista: ${b.reason}`.slice(0, 500)).then(() => 'kick').catch(() => 'błąd');
  if (akcja === 'role') {
    const rola = ids.roleId(guild.id, 'blacklisted');
    return rola ? member.roles.add(rola, 'Black lista').then(() => 'ranga Black Lista').catch(() => 'błąd') : 'brak';
  }
  return 'nic';
}

// dodaj (albo zaktualizuj) wpis + karta na kanale + kara + log; pliki = [{ url, name, size }] z komendy / okienka,
// gotowe = proofy już wgrane na #proofy (np. ze zgłoszenia oszusta)
async function dodaj(guild, { kind = 'blacklist', userId, tag = '', reason, pliki = [], gotowe = [], addedBy, addedByTag = '', source = 'admin' }) {
  if (!SNOW.test(String(userId))) throw new Error('Złe ID');
  const R = RODZAJ[kind];
  const user = await guild.client.users.fetch(userId).catch(() => null);
  const proofs = gotowe.length ? gotowe : pliki.length ? await proofy.zapisz(guild, `Dowody - ${R.nazwa}`, [ui.row('Osoba', `<@${userId}> ${ui.code(tag || user?.username || userId)}`), ui.row('Powód', ui.code(reason)), ui.row('Dodał', `<@${addedBy}>`)], pliki, { user }) : [];
  const b = await Blacklist.findOneAndUpdate(
    { guildId: guild.id, userId, kind },
    { $set: { tag: tag || user?.username || '', reason, addedBy, addedByTag, source, hasProof: proofs.length > 0 }, ...(proofs.length ? { $push: { proofs: { $each: proofs } } } : {}) },
    { upsert: true, new: true, runValidators: true },
  );
  const id = ids.channelId(guild.id, R.kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    const stara = b.messageId && (await ch.messages.fetch(b.messageId).catch(() => null));
    const msg = stara ? await stara.edit(ui.forEdit(await karta(guild, b))) : await ch.send(await karta(guild, b));
    if (!stara) await Blacklist.updateOne({ _id: b._id }, { messageId: msg.id, channelId: ch.id });
    sticky.poWiadomosci(ch, R.panel, 1500);
  }
  const kara = await ukarz(guild, b);
  registry.refreshSoon(guild, R.panel);
  await log(guild, 'kary', kind === 'oszust' ? 'Dodano Oszusta' : 'Dodano Na Black Listę', [ui.row('Osoba', kto(user || { id: userId, tag })), ui.row('Powód', ui.code(reason)), ui.row('Dowody', proofs.length ? proofy.linki(proofs) : ui.code('Nie')), ui.row('Dodał', `<@${addedBy}>`), ui.row('Akcja', ui.code(kara))], { user });
  return b;
}

async function usun(guild, userId, byId, kind = 'blacklist') {
  const b = await Blacklist.findOneAndDelete({ guildId: guild.id, userId, kind });
  if (!b) return null;
  const R = RODZAJ[kind];
  const ch = b.channelId && (await guild.channels.fetch(b.channelId).catch(() => null));
  if (ch && b.messageId) await (await ch.messages.fetch(b.messageId).catch(() => null))?.delete().catch(() => {});
  const rola = ids.roleId(guild.id, R.rola);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member && rola) await member.roles.remove(rola, `Zdjęty z: ${R.nazwa}`).catch(() => {});
  if (kind === 'blacklist' && config.blacklist.onJoin === 'ban') await guild.bans.remove(userId, 'Zdjęty z black listy').catch(() => {});
  registry.refreshSoon(guild, R.panel);
  await log(guild, 'kary', kind === 'oszust' ? 'Usunięto Oszusta' : 'Usunięto Z Black Listy', [ui.row('Osoba', `<@${userId}> ${ui.code(b.tag || userId)}`), ui.row('Usunął', `<@${byId}>`)]);
  return b;
}

// wyszukaj po ID, wzmiance albo nicku (obie listy)
async function znajdz(guildId, fraza) {
  const id = String(fraza || '').replace(/[<@!>]/g, '').trim();
  if (SNOW.test(id)) return Blacklist.find({ guildId, userId: id }).lean();
  const re = new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  return Blacklist.find({ guildId, tag: re }).lean();
}

// okienko „Dodaj dowody” (komenda z dowody: Tak, a bez załączników)
const oknoDowodow = (kind, userId, powod) =>
  ui.modal(`bl:dodajM:${kind}:${userId}`, kind === 'oszust' ? 'Dodaj Oszusta' : 'Dodaj Na Blacklistę', [
    { id: 'powod', label: 'Powód', style: 'paragraph', value: powod, max: 400 },
    { id: 'dowody', label: 'Dowody (screeny, nagrania)', type: 'file', maxValues: 10 },
  ]);

// ───────────── PRZYCISKI I OKIENKA ─────────────
async function handle(i) {
  const [, akcja, kind, userId] = i.customId.split(':');
  if (akcja === 'spr') return i.showModal(ui.modal('bl:sprM', 'Sprawdź Osobę', [{ id: 'kto', label: 'ID albo nick osoby', placeholder: 'np. 123456789012345678 albo nick', max: 40 }]));
  if (akcja === 'sprM') {
    const fraza = ui.wartosc(i, 'kto');
    const lista = await znajdz(i.guildId, fraza);
    if (!lista.length) return i.reply(ui.notice(`${ui.code(fraza)} **nie ma** ani na __Black Liście__, ani wśród __oszustów__. Mimo to - **handluj** tylko __przez ticket__!`, 'ok', 'Sprawdź Osobę'));
    const b = lista[0];
    return i.reply(
      ui.panel({
        title: 'Uwaga',
        blocks: [
          [
            ui.quote(`**Ta osoba jest** na naszej __${lista.map((x) => RODZAJ[x.kind].lista).join(' i ')}__ - **nie handluj** z nią!`, e('ban')),
            '',
            ui.row('Osoba', `<@${b.userId}> ${ui.code(b.tag || '—')}`),
            ...lista.map((x) => ui.row(`Powód (${RODZAJ[x.kind].nazwa})`, ui.code(x.reason))),
            ui.row('Dodano', ui.ts(b.createdAt)),
          ].join('\n'),
        ],
        ephemeral: true,
        color: ui.KOLORY.err,
        footer: 'Sprawdź Osobę',
      }),
    );
  }
  if (akcja === 'dowody') {
    const b = await Blacklist.findOne({ guildId: i.guildId, userId, kind }).lean();
    if (!b?.proofs?.length) return i.reply(ui.notice('Do tego wpisu **nie dodano** dowodów.', 'info', 'Dowody'));
    await i.deferReply({ flags: ui.EPH });
    const pliki = await proofy.pokaz(i.guild, b.proofs);
    if (!pliki.length) return i.editReply(ui.forEdit(ui.notice('Dowody **zniknęły** z #proofy (ktoś usunął wiadomość).', 'err', 'Dowody')));
    const obrazy = pliki.filter((p) => /\.(png|jpe?g|gif|webp)(\?|$)/i.test(p.name || p.url));
    const inne = pliki.filter((p) => !obrazy.includes(p));
    return i.editReply(
      ui.forEdit(
        ui.panel({
          title: 'Dodane Dowody',
          blocks: [
            [ui.row('Osoba', `<@${b.userId}> ${ui.code(b.tag || '—')}`), ui.row('Powód', ui.code(b.reason)), ui.row('Plików', ui.code(pliki.length))].join('\n'),
            obrazy.length ? { gallery: obrazy.map((p) => p.url) } : null,
            inne.length ? inne.map((p, n) => ui.li(`[${ui.code(p.name || `Plik ${n + 1}`)}](${p.url})`)).join('\n') : null,
          ],
          ephemeral: true,
          footer: `${RODZAJ[kind]?.nazwa || 'Blacklista'} | Dowody`,
        }),
      ),
    );
  }
  // od tego miejsca – tylko administracja
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'usun') {
    await i.deferReply({ flags: ui.EPH });
    const b = await usun(i.guild, userId, i.user.id, kind);
    return i.editReply(ui.forEdit(b ? ui.notice(`**Zdjęto** <@${userId}> z listy.`, 'ok', RODZAJ[kind].nazwa) : ui.notice('Tej osoby **już nie ma** na liście.', 'err')));
  }
  if (akcja === 'dodajM') {
    const pliki = ui.pliki(i, 'dowody');
    if (!pliki.length) return i.reply(ui.notice('Dorzuć **min. 1 plik** z dowodem - albo użyj komendy z __dowody: Nie__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const user = await i.client.users.fetch(userId).catch(() => null);
    await dodaj(i.guild, { kind, userId, tag: user?.username || '', reason: ui.wartosc(i, 'powod'), pliki, addedBy: i.user.id, addedByTag: i.user.username });
    return i.editReply(ui.forEdit(ui.notice(`**Dodano** <@${userId}> ${kind === 'oszust' ? 'do __oszustów__' : 'na __Black Listę__'} - z dowodami (${pliki.length}).`, 'ok', RODZAJ[kind].nazwa)));
  }
  return null;
}

// /blacklista i /dodaj-oszusta (wspólna obsługa komend)
async function zKomendy(interaction, kind) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  const u = interaction.options.getUser(kind === 'oszust' ? 'oszust' : 'user');
  const powod = interaction.options.getString('powod');
  const zDowodami = interaction.options.getString('dowody') === 'tak';
  if (u.id === interaction.user.id) return interaction.reply(ui.notice('Nie dodasz **samego siebie**!', 'err'));
  const pliki = ['dowod1', 'dowod2', 'dowod3'].map((n) => interaction.options.getAttachment(n)).filter(Boolean).map((a) => ({ url: a.url, name: a.name, size: a.size }));
  if (zDowodami && !pliki.length) return interaction.showModal(oknoDowodow(kind, u.id, powod));
  await interaction.deferReply({ flags: ui.EPH });
  await dodaj(interaction.guild, { kind, userId: u.id, tag: u.username, reason: powod, pliki: zDowodami ? pliki : [], addedBy: interaction.user.id, addedByTag: interaction.user.username });
  return interaction.editReply(ui.forEdit(ui.notice(`**Dodano** <@${u.id}> ${kind === 'oszust' ? 'do __oszustów__' : 'na __Black Listę__'}.`, 'ok', RODZAJ[kind].nazwa)));
}

// ───────────── WEJŚCIE NA SERWER ─────────────
async function guildMemberAdd(member) {
  const lista = await Blacklist.find({ guildId: member.guild.id, userId: member.id }).lean();
  for (const b of lista) {
    const kara = await ukarz(member.guild, b);
    await log(member.guild, 'kary', `${RODZAJ[b.kind].nazwa} - Wejście`, [ui.row('Osoba', kto(member.user)), ui.row('Powód', ui.code(b.reason)), ui.row('Akcja', ui.code(kara))], { user: member.user });
  }
}

module.exports = { name: 'blacklista', prefix: 'bl', handle, events: { guildMemberAdd }, czyNaLiscie, dodaj, usun, znajdz, zKomendy, RODZAJ };
