// 🛡️ SecurityMm™︲LISTA OSZUSTÓW (#oszuści): /oszust albo przyjęte zgłoszenie (scam.js) → karta z tym, za co i na ile, oraz dowodami.
// Osoba z listy traci rangę Członek i dostaje „Oszust” (config.scam.onJoin) – także wtedy, gdy wejdzie jeszcze raz.
// Zdjęcie z listy oddaje dostęp. „Sprawdź Osobę” jest w check.js, a panel zawsze wraca na dół kanału.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const proofy = require('../services/proofy.js');
const pings = require('./pings.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Scammer } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.scam;
const LISTA = 'Lista Oszustów';
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
// „<@123…>”, „123…” → ID (null = to nie jest ID)
const czyteId = (txt) => {
  const id = String(txt || '').replace(/[<@!>\s]/g, '');
  return ids.SNOWFLAKE.test(id) ? id : null;
};
const naLiscie = (guildId, userId) => Scammer.findOne({ guildId, userId }).lean();

registry.register('scam', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'oszust')],
    rows: [ui.buttons(ui.button('sp:start', 'Sprawdź Osobę', e('lupa')), ui.button('os:zglos', 'Zgłoś Oszusta', e('uwaga')))],
    banner: 'scam',
  }),
);

// ───────────── KARTA ─────────────
const ktoTo = (s) => [ui.row('Osoba', `<@${s.userId}>`, e('osoba')), s.tag ? ui.row('TAG', ui.code(s.tag), e('konto')) : null, ui.row('ID', ui.code(s.userId), e('hashtag'))].filter(Boolean);
const zaCo = (s) => [
  ui.row('Powód', ui.code(s.reason), e('info')),
  s.amountText ? ui.row('Kwota', ui.code(s.amountText), e('pieniadze')) : null,
  ui.row('Na Liście Od', ui.ts(s.createdAt, 'D'), e('kalendarz')),
].filter(Boolean);
const przyciskDowodow = (s) => (s.proofs?.length ? ui.button(`ol:dowody:${s.userId}`, 'Pokaż Dowody', e('aparat')) : null);
async function karta(guild, s) {
  const user = await guild.client.users.fetch(s.userId).catch(() => null);
  const dowody = przyciskDowodow(s);
  return ui.panel({ title: 'Oszust', blocks: [{ text: ktoTo(s).join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }, zaCo(s).join('\n')], rows: dowody ? [ui.buttons(dowody)] : [], color: ui.KOLORY.err, ...pings.naGore(guild.id, 'pingScam') });
}

// ───────────── KARA I DOSTĘP ─────────────
const KARA = { role: 'Ranga Oszust', kick: 'Wyrzucenie', ban: 'Ban', nic: 'Sam wpis' };
async function ukarz(guild, s) {
  const member = await guild.members.fetch(s.userId).catch(() => null);
  if (!member) return 'Nie ma na serwerze';
  if (ids.isTeam(member)) return 'Osoba z zespołu';
  const akcja = config.scam.onJoin;
  const powod = `${LISTA}: ${s.reason}`.slice(0, 500);
  const ok = () => KARA[akcja];
  const blad = (err) => {
    console.error(`⚠️ ${LISTA}:`, err.message);
    return 'Bot nie ma uprawnień';
  };
  if (akcja === 'ban' || akcja === 'kick') return KARY[akcja].zrob(member, powod).then(ok, blad);
  if (akcja !== 'role') return KARA.nic;
  const rola = ids.roleId(guild.id, 'scammer');
  const czlonek = ids.roleId(guild.id, 'member');
  if (!rola) return 'Brak rangi - wpisz /setup';
  // „Członek” daje dostęp do kanałów, więc musi zniknąć (samo dołożenie rangi niczego by nie zasłoniło)
  if (czlonek && member.roles.cache.has(czlonek)) await member.roles.remove(czlonek, powod).catch(blad);
  return member.roles.add(rola, powod).then(ok, blad);
}
async function oddajDostep(guild, userId) {
  if (config.scam.onJoin === 'ban') {
    oznacz(userId);
    return guild.bans.remove(userId, 'Zdjęcie z listy oszustów').catch(() => {});
  }
  const member = await guild.members.fetch(userId).catch(() => null);
  const rola = ids.roleId(guild.id, 'scammer');
  if (!member || !rola || !member.roles.cache.has(rola)) return null;
  await member.roles.remove(rola, 'Zdjęcie z listy oszustów').catch(() => {});
  const czlonek = ids.roleId(guild.id, 'member');
  return czlonek ? member.roles.add(czlonek, 'Zdjęcie z listy oszustów').catch(() => {}) : null;
}

// ───────────── DODAJ / USUŃ ─────────────
// pliki = z komendy, gotowe = dowody już wgrane na #dowody (ze zgłoszenia) → wpis
async function dodaj(guild, { user, userId = user.id, tag = user?.username || '', reason, amountText = '', pliki = [], gotowe = [], byId }) {
  const dowody = gotowe.length ? gotowe : await proofy.zapisz(guild, `Dowody - ${LISTA}`, [ui.row('Osoba', `<@${userId}> ${ui.code(tag || userId)}`, e('osoba')), ui.row('Powód', ui.code(reason), e('info')), ui.row('Dodaje', `<@${byId}>`, e('korona'))], pliki, { user });
  const s = await Scammer.findOneAndUpdate({ guildId: guild.id, userId }, { $set: { tag, reason, addedBy: byId, ...(amountText ? { amountText } : {}) }, ...(dowody.length ? { $push: { proofs: { $each: dowody } } } : {}) }, { upsert: true, new: true, runValidators: true }).lean();
  const id = ids.channelId(guild.id, 'scam');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    // ta sama osoba drugi raz = poprawiona karta, a nie druga
    const stara = s.messageId && (await ch.messages.fetch(s.messageId).catch(() => null));
    const p = await karta(guild, s);
    const msg = stara ? await stara.edit(ui.forEdit(p)) : await ch.send(p);
    if (!stara) await Scammer.updateOne({ _id: s._id }, { messageId: msg.id, channelId: ch.id });
    sticky.poWiadomosci(ch, 'scam');
  }
  const kara = await ukarz(guild, s);
  await log(guild, 'kary', `Dodane: ${LISTA}`, [ui.row('Osoba', user ? kto(user) : `<@${userId}>`, e('osoba')), ui.row('Powód', ui.code(reason), e('info')), dowody.length ? ui.row('Dowody', proofy.linki(dowody), e('aparat')) : null, ui.row('Kara', ui.code(kara), e('mlotek')), ui.row('Dodaje', `<@${byId}>`, e('korona'))], { user, color: ui.KOLORY.err });
  // ta osoba ma właśnie otwartą transakcję → bot ją zatrzymuje
  await require('./deals.js').bezOsoby(guild, user || { id: userId, username: tag || userId }, 'oszust');
  return s;
}
async function usun(guild, userId, byId) {
  const s = await Scammer.findOneAndDelete({ guildId: guild.id, userId }).lean();
  if (!s) return null;
  const ch = s.channelId && (await guild.channels.fetch(s.channelId).catch(() => null));
  const msg = ch && s.messageId && (await ch.messages.fetch(s.messageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
  await oddajDostep(guild, userId);
  await log(guild, 'kary', `Zdjęte: ${LISTA}`, [ui.row('Osoba', `<@${userId}> ${ui.code(s.tag || userId)}`, e('osoba')), ui.row('Za Co', ui.code(s.reason), e('info')), ui.row('Zdejmuje', `<@${byId}>`, e('korona'))], { color: ui.KOLORY.ok });
  return s;
}

// ───────────── PRZYCISKI I /oszust ─────────────
async function handle(i) {
  const [, akcja, userId] = i.customId.split(':');
  if (akcja === 'dowody') {
    await i.deferReply({ flags: ui.EPH });
    const s = await naLiscie(i.guildId, userId);
    const p = s?.proofs?.length && (await proofy.widok(i.guild, s.proofs, 'Dowody'));
    return i.editReply(ui.forEdit(p || ODP('Tych dowodów **już nie ma**.', 'err')));
  }
  if (akcja === 'del') {
    if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
    await i.deferUpdate();
    const s = await usun(i.guild, userId, i.user.id);
    return i.editReply(ui.forEdit(s ? ODP(`<@${userId}> **nie jest** już na __liście oszustów__.`) : ODP('Tej osoby **nie ma** już na __liście__.', 'info')));
  }
  return null;
}
// kogo nie da się wpisać na listę → powód albo null
async function odmowa(guild, user, byId) {
  if (user.id === byId || user.bot) return 'Tej osoby **nie dodasz** na __listę__.';
  const member = await guild.members.fetch(user.id).catch(() => null);
  return member && ids.isTeam(member) ? 'Ta osoba jest w **naszym zespole**. Najpierw zabierz jej __rangę__.' : null;
}
async function zKomendy(i) {
  const user = i.options.getUser('osoba');
  if (i.options.getSubcommand() === 'usun') {
    await i.deferReply({ flags: ui.EPH });
    const s = await usun(i.guild, user.id, i.user.id);
    return i.editReply(ui.forEdit(s ? ODP(`<@${user.id}> **nie jest** już na __liście oszustów__.`) : ODP('Tej osoby **nie ma** na __liście oszustów__.', 'err')));
  }
  const reason = ui.clean(i.options.getString('powod'));
  const stop = reason ? await odmowa(i.guild, user, i.user.id) : '**Wpisz** powód.';
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const pliki = ['dowod1', 'dowod2', 'dowod3'].map((n) => i.options.getAttachment(n)).filter(Boolean).map((a) => ({ url: a.url, name: a.name, size: a.size }));
  await dodaj(i.guild, { user, reason, amountText: ui.clean(i.options.getString('kwota')).slice(0, 40), pliki, byId: i.user.id });
  return i.editReply(ui.forEdit(ODP(`<@${user.id}> jest już na __liście oszustów__.`)));
}

// ktoś z listy wchodzi na serwer → kara jeszcze raz
async function guildMemberAdd(member) {
  const s = await naLiscie(member.guild.id, member.id);
  if (!s) return;
  const kara = await ukarz(member.guild, s);
  await log(member.guild, 'bezpieczenstwo', 'Wejście Osoby Z Listy Oszustów', [ui.row('Osoba', kto(member.user), e('osoba')), ui.row('Powód', ui.code(s.reason), e('info')), ui.row('Kara', ui.code(kara), e('mlotek'))], { user: member.user, color: ui.KOLORY.err });
}

module.exports = { name: 'lista oszustów', prefix: 'ol', handle, events: { guildMemberAdd }, dodaj, usun, naLiscie, czyteId, odmowa, ktoTo, zaCo, przyciskDowodow, zKomendy };
