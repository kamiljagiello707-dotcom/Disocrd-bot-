// 🧨 Anatrade™︲BLACKLISTA I OSZUŚCI: /blacklista i /oszust → karta na #blacklista / #oszuści (kto, za co, od kiedy, dowody).
// Osoba z listy traci rangę Członek i dostaje „Blacklista” albo „Oszust” (config.blacklist.onJoin) – także wtedy, gdy wejdzie jeszcze raz.
// Zdjęcie z listy oddaje dostęp. „Sprawdź Osobę” działa po ID albo nicku, panel zawsze wraca na dół kanału.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const proofy = require('../services/proofy.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Blacklist } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
// kanał, panel i rola każdej listy
const LISTY = {
  blacklist: { nazwa: 'Blacklista', kanal: 'blacklist', rola: 'blacklisted', ikona: 'zakaz' },
  oszust: { nazwa: 'Oszust', kanal: 'scam', rola: 'scammer', ikona: 'uwaga' },
};
// „<@123…>”, „123…” → ID (null = to nie jest ID)
const czyteId = (txt) => {
  const id = String(txt || '').replace(/[<@!>\s]/g, '');
  return ids.SNOWFLAKE.test(id) ? id : null;
};
const naLiscie = (guildId, userId) => Blacklist.find({ guildId, userId }).lean();

// przyciski są funkcją: powstają przy wysyłaniu panelu, gdy bot ma już wgrane swoje emotki
const panelListy = (klucz, ikona, przyciski) => async () => {
  const tx = config.texts[klucz];
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, ikona)], rows: [ui.buttons(...przyciski())], banner: klucz, footer: tx.title });
};
const sprawdzOsobe = () => ui.button('bl:check', 'Sprawdź Osobę', e('lupa'));
registry.register('blacklist', panelListy('blacklist', 'lupa', () => [sprawdzOsobe()]));
registry.register('scam', panelListy('scam', 'uwaga', () => [ui.button('os:zglos', 'Zgłoś Oszusta', e('uwaga')), sprawdzOsobe()]));

// ───────────── KARTA ─────────────
const wiersze = (b) => [ui.row('Osoba', `<@${b.userId}> ${ui.code(b.tag || '—')}`, e('osoba')), ui.row('ID', ui.code(b.userId), e('hashtag')), ui.row('Powód', ui.code(b.reason), e('info')), ui.row('Na Liście Od', ui.ts(b.createdAt, 'f'), e('kalendarz'))];
async function karta(guild, b) {
  const L = LISTY[b.kind];
  const user = await guild.client.users.fetch(b.userId).catch(() => null);
  return ui.panel({
    title: L.nazwa,
    blocks: [{ text: wiersze(b).join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: b.proofs?.length ? [ui.buttons(ui.button(`bl:dowody:${b.kind}:${b.userId}`, 'Pokaż Dowody', e('obraz')))] : [],
    footer: L.nazwa,
  });
}

// ───────────── KARA I DOSTĘP ─────────────
const KARA = { role: 'Ranga', kick: 'Wyrzucenie', ban: 'Ban', nic: 'Sam wpis' };
async function ukarz(guild, b) {
  const member = await guild.members.fetch(b.userId).catch(() => null);
  if (!member) return 'Nie ma na serwerze';
  if (ids.isTeam(member)) return 'Osoba z zespołu';
  const akcja = config.blacklist.onJoin;
  const powod = `${LISTY[b.kind].nazwa}: ${b.reason}`.slice(0, 500);
  const ok = () => KARA[akcja];
  const blad = (err) => {
    console.error(`⚠️ ${LISTY[b.kind].nazwa}:`, err.message);
    return 'Bot nie ma uprawnień';
  };
  if (akcja === 'ban' || akcja === 'kick') return KARY[akcja].zrob(member, powod).then(ok, blad);
  if (akcja !== 'role') return KARA.nic;
  const rola = ids.roleId(guild.id, LISTY[b.kind].rola);
  const czlonek = ids.roleId(guild.id, 'member');
  if (!rola) return 'Brak rangi - wpisz /setup';
  // „Członek” daje dostęp do kanałów, więc musi zniknąć (samo dołożenie rangi niczego by nie zasłoniło)
  if (czlonek && member.roles.cache.has(czlonek)) await member.roles.remove(czlonek, powod).catch(blad);
  return member.roles.add(rola, powod).then(ok, blad);
}
async function oddajDostep(guild, userId, kind) {
  if (config.blacklist.onJoin === 'ban') {
    oznacz(userId);
    return guild.bans.remove(userId, 'Zdjęcie z listy').catch(() => {});
  }
  const member = await guild.members.fetch(userId).catch(() => null);
  const rola = ids.roleId(guild.id, LISTY[kind].rola);
  if (!member || !rola || !member.roles.cache.has(rola)) return null;
  await member.roles.remove(rola, 'Zdjęcie z listy').catch(() => {});
  const czlonek = ids.roleId(guild.id, 'member');
  if (czlonek && !(await naLiscie(guild.id, userId)).length) await member.roles.add(czlonek, 'Zdjęcie z listy').catch(() => {});
  return null;
}

// ───────────── DODAJ / USUŃ ─────────────
// pliki = z komendy, gotowe = dowody już wgrane na #dowody (ze zgłoszenia oszusta) → wpis
async function dodaj(guild, { kind, user, userId = user.id, tag = user?.username || '', reason, pliki = [], gotowe = [], byId }) {
  const L = LISTY[kind];
  const dowody = gotowe.length ? gotowe : await proofy.zapisz(guild, `Dowody - ${L.nazwa}`, [ui.row('Osoba', `<@${userId}> ${ui.code(tag || userId)}`, e('osoba')), ui.row('Powód', ui.code(reason), e('info')), ui.row('Dodaje', `<@${byId}>`, e('korona'))], pliki, { user });
  const b = await Blacklist.findOneAndUpdate({ guildId: guild.id, userId, kind }, { $set: { tag, reason, addedBy: byId }, ...(dowody.length ? { $push: { proofs: { $each: dowody } } } : {}) }, { upsert: true, new: true, runValidators: true }).lean();
  const id = ids.channelId(guild.id, L.kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    // ta sama osoba drugi raz = poprawiona karta, a nie druga
    const stara = b.messageId && (await ch.messages.fetch(b.messageId).catch(() => null));
    const msg = stara ? await stara.edit(ui.forEdit(await karta(guild, b))) : await ch.send(await karta(guild, b));
    if (!stara) await Blacklist.updateOne({ _id: b._id }, { messageId: msg.id, channelId: ch.id });
    sticky.poWiadomosci(ch, L.kanal);
  }
  const kara = await ukarz(guild, b);
  await log(guild, 'kary', `Dodane: ${L.nazwa}`, [ui.row('Osoba', user ? kto(user) : `<@${userId}>`, e('osoba')), ui.row('Powód', ui.code(reason), e('info')), dowody.length ? ui.row('Dowody', proofy.linki(dowody), e('obraz')) : null, ui.row('Kara', ui.code(kara), e('mlotek')), ui.row('Dodaje', `<@${byId}>`, e('korona'))], { user, color: ui.KOLORY.err });
  return b;
}
async function usun(guild, userId, kind, byId) {
  const b = await Blacklist.findOneAndDelete({ guildId: guild.id, userId, kind }).lean();
  if (!b) return null;
  const ch = b.channelId && (await guild.channels.fetch(b.channelId).catch(() => null));
  const msg = ch && b.messageId && (await ch.messages.fetch(b.messageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
  await oddajDostep(guild, userId, kind);
  await log(guild, 'kary', `Zdjęte: ${LISTY[kind].nazwa}`, [ui.row('Osoba', `<@${userId}> ${ui.code(b.tag || userId)}`, e('osoba')), ui.row('Zdejmuje', `<@${byId}>`, e('korona'))], { color: ui.KOLORY.ok });
  return b;
}

// ───────────── „SPRAWDŹ OSOBĘ” ─────────────
async function sprawdz(i) {
  const wpis = ui.clean(ui.wartosc(i, 'kto')).replace(/^@/, '');
  const id = czyteId(wpis);
  const wszystkie = id ? await naLiscie(i.guildId, id) : await Blacklist.find({ guildId: i.guildId, tag: new RegExp(`^${wpis.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
  if (!wszystkie.length) return i.reply(ODP(`**Czysto!** ${ui.code(wpis)} nie ma na naszych __listach__.`, 'ok', 'Sprawdź Osobę'));
  const lista = wszystkie.filter((b) => b.userId === wszystkie[0].userId); // ten sam nick mogły mieć dwie osoby
  return i.reply(
    ui.panel({
      title: 'Uwaga',
      blocks: [[ui.quote('**Uważaj**, ta osoba jest na naszej __liście__!', e('uwaga')), '', ui.row('Osoba', `<@${lista[0].userId}> ${ui.code(lista[0].tag || '—')}`, e('osoba')), ...lista.map((b) => ui.row(LISTY[b.kind].nazwa, ui.code(b.reason), e(LISTY[b.kind].ikona)))].join('\n')],
      rows: [ui.buttons(...lista.filter((b) => b.proofs?.length).map((b) => ui.button(`bl:dowody:${b.kind}:${b.userId}`, lista.length > 1 ? `Dowody: ${LISTY[b.kind].nazwa}` : 'Pokaż Dowody', e('obraz'))), ...(ids.isMod(i.member) ? lista.map((b) => ui.button(`bl:del:${b.kind}:${b.userId}`, lista.length > 1 ? `Zdejmij: ${LISTY[b.kind].nazwa}` : 'Zdejmij Z Listy', e('kosz'))) : []))].filter((r) => r.components.length),
      ephemeral: true,
      color: ui.KOLORY.err,
      footer: 'Sprawdź Osobę',
    }),
  );
}
async function handle(i) {
  const [, akcja, kind, userId] = i.customId.split(':');
  if (akcja === 'check') return i.showModal(ui.modal('bl:checkM', 'Sprawdź Osobę', [{ id: 'kto', label: 'ID Albo Nick', placeholder: 'np. 123456789012345678', max: 40 }]));
  if (akcja === 'checkM') return sprawdz(i);
  if (akcja === 'dowody') {
    await i.deferReply({ flags: ui.EPH });
    const b = await Blacklist.findOne({ guildId: i.guildId, userId, kind }).lean();
    const p = b?.proofs?.length && (await proofy.widok(i.guild, b.proofs, 'Dowody'));
    return i.editReply(ui.forEdit(p || ODP('Tych dowodów **już nie ma**.', 'err')));
  }
  if (akcja === 'del') {
    if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
    await i.deferUpdate();
    const b = await usun(i.guild, userId, kind, i.user.id);
    return i.editReply(ui.forEdit(b ? ODP(`<@${userId}> **nie jest** już na __liście__.`) : ODP('Tej osoby **już nie ma** na __liście__.', 'info')));
  }
  return null;
}

// /blacklista i /oszust: dodaj • usun
// ta sama budowa /blacklista i /oszust: dodaj (osoba, powód, do 3 dowodów) | usun (osoba)
const osoba = (o) => o.setName('osoba').setDescription('Kto? (można wkleić ID)').setRequired(true);
const komenda = (k) =>
  k
    .addSubcommand((s) => ['dowod1', 'dowod2', 'dowod3'].reduce((x, n) => x.addAttachmentOption((o) => o.setName(n).setDescription('Screen albo film')), s.setName('dodaj').setDescription('Dodaje osobę na listę').addUserOption(osoba).addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300))))
    .addSubcommand((s) => s.setName('usun').setDescription('Zdejmuje osobę z listy').addUserOption(osoba));
async function zKomendy(i, kind) {
  const user = i.options.getUser('osoba');
  if (i.options.getSubcommand() === 'usun') {
    await i.deferReply({ flags: ui.EPH });
    const b = await usun(i.guild, user.id, kind, i.user.id);
    return i.editReply(ui.forEdit(b ? ODP(`<@${user.id}> **nie jest** już na __liście__.`) : ODP('Tej osoby **nie ma** na __liście__.', 'err')));
  }
  const member = await i.guild.members.fetch(user.id).catch(() => null);
  if (user.id === i.user.id || user.bot) return i.reply(ODP('Tej osoby **nie dodasz** na __listę__.', 'err'));
  if (member && ids.isTeam(member)) return i.reply(ODP('Ta osoba jest w **naszym zespole**. Najpierw zabierz jej __rangę__.', 'err'));
  const reason = ui.clean(i.options.getString('powod'));
  if (!reason) return i.reply(ODP('**Wpisz** powód.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const pliki = ['dowod1', 'dowod2', 'dowod3'].map((n) => i.options.getAttachment(n)).filter(Boolean).map((a) => ({ url: a.url, name: a.name, size: a.size }));
  await dodaj(i.guild, { kind, user, reason, pliki, byId: i.user.id });
  return i.editReply(ui.forEdit(ODP(`<@${user.id}> jest już na __liście__.`, 'ok', LISTY[kind].nazwa)));
}

// ktoś z listy wchodzi na serwer → kara jeszcze raz
async function guildMemberAdd(member) {
  for (const b of await naLiscie(member.guild.id, member.id)) {
    const kara = await ukarz(member.guild, b);
    await log(member.guild, 'kary', `Wejście Osoby Z Listy: ${LISTY[b.kind].nazwa}`, [ui.row('Osoba', kto(member.user), e('osoba')), ui.row('Powód', ui.code(b.reason), e('info')), ui.row('Kara', ui.code(kara), e('mlotek'))], { user: member.user, color: ui.KOLORY.err });
  }
}
// ludzie piszą na kanale → panel wraca na dół
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const L = Object.values(LISTY).find((x) => ids.channelId(msg.guild.id, x.kanal) === msg.channelId);
  if (L) sticky.poWiadomosci(msg.channel, L.kanal);
}

module.exports = { name: 'blacklista', prefix: 'bl', handle, events: { guildMemberAdd, messageCreate }, dodaj, usun, naLiscie, czyteId, zKomendy, komenda };
