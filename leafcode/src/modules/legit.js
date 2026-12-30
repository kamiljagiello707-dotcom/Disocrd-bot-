// 🍂 LeafCode︲ZAZNACZ REAKCJE: panel z prawdziwymi reakcjami ✔ i ✖ pod wiadomością, a w nazwie kanału licznik ✔.
// Jedna osoba = jedna reakcja (nowa zdejmuje starą). Reakcja ✖ wymaga dowodu: bot woła tę osobę pod panelem i daje czas (config.legit.proofMin),
// a bez dowodu reakcja znika i leci przerwa (config.legit.breakDays). Zdjęcie ✖ przed czasem = nic się nie dzieje.
// Czas liczy się od daty w bazie, a po starcie bot sam wyrównuje bazę z tym, co stoi pod panelem.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const proofy = require('../services/proofy.js');
const { KARY } = require('../services/moderacja.js');
const { toNasza } = require('../emojis.js');
const { LegitVote } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.legit;
const L = config.legit;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const PRZERWA = Math.min(L.breakDays || 0, 28) * DZIEN; // 28 dni to najdłuższa przerwa na Discordzie
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

// ───────────── REAKCJE ─────────────
const ZWYKLE = { tak: '✅', nie: '❌' }; // gdy nasza emotka nie jest wgrana
const emotka = (vote) => ui.reakcja(vote, ZWYKLE[vote]);
const znak = (em) => /:(\d+)>$/.exec(em)?.[1] || em; // ID własnej emotki albo sam znak
// emotka reakcji → 'tak' | 'nie' | null (obca reakcja); po zmianie obrazka liczą się też reakcje z poprzednią wersją emotki
const obecna = (emoji, v) => [znak(emotka(v)), ZWYKLE[v]].includes(emoji.id || emoji.name);
const glosZ = (emoji) => Object.keys(ZWYKLE).find((v) => obecna(emoji, v) || (emoji.id && toNasza(emoji.name, v))) || null;
async function zdejmij(msg, vote, userId) {
  for (const r of msg?.reactions.cache.values() || []) if (glosZ(r.emoji) === vote) await r.users.remove(userId).catch(() => {});
}
async function wiadomoscPanelu(guild) {
  const p = state.get(guild.id).panels.legit;
  const ch = p && (await guild.channels.fetch(p.channelId).catch(() => null));
  return ch ? ch.messages.fetch(p.messageId).catch(() => null) : null;
}

registry.register(
  'legit',
  async () => {
    const dane = { yes: emotka('tak'), no: emotka('nie'), min: L.proofMin, days: ui.odm(PRZERWA / DZIEN, 'dzień', 'dni', 'dni') };
    const wiersz = (tresc, ikona) => ui.quote(ui.fill(tresc, dane), ikona);
    return ui.panel({
      title: TX.title,
      blocks: [[wiersz(TX.yes, e('tak')), wiersz(TX.no, e('nie'))].join('\n'), ...(L.proofMin ? ['sep', wiersz(PRZERWA ? TX.rule : TX.ruleSoft)] : [])],
      banner: 'legit',
      footer: TX.title,
    });
  },
  // po wysłaniu panelu: ✔ i ✖ od bota, żeby wystarczyło kliknąć
  async (msg) => {
    for (const vote of Object.keys(ZWYKLE)) {
      const stara = msg.reactions.cache.find((r) => r.me && glosZ(r.emoji) === vote);
      if (stara && (obecna(stara.emoji, vote) || stara.count > 1)) continue; // klikniętej przez kogoś nie ruszamy
      await stara?.remove().catch(() => {});
      await msg.react(emotka(vote)).catch(() => msg.react(ZWYKLE[vote]));
    }
    await wyrownaj(msg);
  },
);

// ───────────── GŁOSY ─────────────
const licznik = (guild) => liczniki.odswiez(guild, 'legit');
async function usunPytanie(guild, glos) {
  const ch = glos?.askMessageId && (await guild.channels.fetch(glos.askChannelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(glos.askMessageId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
}
// „dodaj dowód” pod panelem – widać je na kanale, ale kliknie tylko ta osoba
async function popros(msg, userId, dueAt) {
  const pytanie = await msg.channel
    .send(
      ui.info([ui.zaczepka({ body: TX.ask, cta: ui.fill(PRZERWA ? TX.askCta : TX.askCtaSoft, { when: ui.ts(dueAt) }) }, 'uwaga')], {
        title: 'Dowód na reakcję',
        rows: [ui.buttons(ui.button(`lg:dowod:${userId}`, TX.button, e('obraz')))],
        top: `<@${userId}>`,
        mentions: { users: [userId] },
        footer: TX.title,
      }),
    )
    .catch((err) => console.error('⚠️ Prośba o dowód:', err.message));
  if (!pytanie) return;
  const r = await LegitVote.updateOne({ guildId: msg.guildId, userId, vote: 'nie', dueAt }, { askChannelId: msg.channelId, askMessageId: pytanie.id });
  if (!r.matchedCount) await pytanie.delete().catch(() => {}); // reakcja zniknęła, zanim wiadomość doszła
}
async function zaglosuj(msg, userId, vote) {
  const { guild } = msg;
  const member = await guild.members.fetch(userId).catch(() => null);
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => null));
  if (!user || user.bot) return;
  // ✖ nie dla zespołu, osób z blacklisty i tych, których już tu nie ma
  if (ids.maRole(member, ['blacklisted', 'scammer']) || (vote === 'nie' && (!member || ids.isTeam(member)))) return void (await zdejmij(msg, vote, userId));
  const dueAt = vote === 'nie' && L.proofMin ? new Date(Date.now() + L.proofMin * MIN) : null;
  const stary = await LegitVote.findOneAndUpdate({ guildId: guild.id, userId }, { vote, reason: '', proofs: [], dueAt, askChannelId: null, askMessageId: null }, { upsert: true, runValidators: true }).lean();
  await usunPytanie(guild, stary);
  if (stary && stary.vote !== vote) await zdejmij(msg, stary.vote, userId);
  if (dueAt) await popros(msg, userId, dueAt);
  await licznik(guild);
}
// baza = to, co stoi pod panelem (ktoś mógł zmienić reakcję, gdy bot był wyłączony)
async function wyrownaj(msg) {
  const reakcje = new Map(); // userId → ['tak', 'nie']
  for (const r of [...msg.reactions.cache.values()]) {
    const vote = glosZ(r.emoji);
    if (!vote) {
      if (r.me) await r.remove().catch(() => {}); // stara wersja naszej emotki
      continue;
    }
    for (let after; ; ) {
      const strona = await r.users.fetch({ limit: 100, ...(after ? { after } : {}) }); // błąd = nic nie ruszamy, spróbujemy przy następnym starcie
      for (const u of strona.values()) if (!u.bot) reakcje.set(u.id, [...(reakcje.get(u.id) || []), vote]);
      if (strona.size < 100) break;
      after = strona.lastKey();
    }
  }
  const baza = new Map((await LegitVote.find({ guildId: msg.guildId }).lean()).map((g) => [g.userId, g]));
  for (const g of baza.values())
    if (!reakcje.has(g.userId)) {
      await LegitVote.deleteOne({ _id: g._id });
      await usunPytanie(msg.guild, g);
    }
  for (const [userId, lista] of reakcje) {
    const teraz = baza.get(userId)?.vote;
    if (lista.length === 1 && lista[0] === teraz) continue;
    // obie naraz: nowsza jest ta, której nie ma w bazie; bez głosu w bazie zostaje ✔
    if (lista.length > 1 && !teraz) await zdejmij(msg, 'nie', userId);
    await zaglosuj(msg, userId, lista.length > 1 ? (teraz === 'tak' ? 'nie' : 'tak') : lista[0]);
  }
  await licznik(msg.guild);
}

// reakcja pod naszym panelem? → jego wiadomość
async function naPanelu({ message }) {
  const p = message.guild && state.get(message.guild.id).panels.legit;
  if (!p || p.messageId !== message.id) return null;
  return message.partial ? message.fetch().catch(() => null) : message;
}
async function messageReactionAdd(reaction, user) {
  const vote = user.id !== user.client.user.id && glosZ(reaction.emoji);
  const msg = vote && (await naPanelu(reaction));
  if (msg) await zaglosuj(msg, user.id, vote);
}
async function messageReactionRemove(reaction, user) {
  const vote = glosZ(reaction.emoji);
  if (!vote || !(await naPanelu(reaction))) return;
  // gdy to bot zdjął starą reakcję, w bazie jest już nowy głos i nic tu nie pasuje
  const glos = await LegitVote.findOneAndDelete({ guildId: reaction.message.guild.id, userId: user.id, vote }).lean();
  if (!glos) return;
  await usunPytanie(reaction.message.guild, glos);
  await licznik(reaction.message.guild);
}

// ───────────── DOWÓD ─────────────
async function handle(i) {
  const [, akcja, userId] = i.customId.split(':');
  if (akcja === 'dowod' || akcja === 'dowodM') {
    if (i.user.id !== userId) return i.reply(ODP('Ten przycisk jest przeznaczony dla <@' + userId + '>.', 'err'));
    const glos = await LegitVote.findOne({ guildId: i.guildId, userId, vote: 'nie', dueAt: { $ne: null } }).lean();
    if (!glos) return i.reply(ODP('Ta sprawa jest już **zamknięta**.', 'info'));
    if (akcja === 'dowod')
      return i.showModal(
        ui.modal(`lg:dowodM:${userId}`, TX.button, [
          { id: 'powod', label: 'Opis zastrzeżeń', style: 'paragraph', placeholder: 'np. projekt niezgodny z ustaleniami', min: 10, max: 500 },
          { id: 'dowody', label: 'Dowód', type: 'file', maxValues: 5 },
        ]),
      );
    const powod = ui.clean(ui.wartosc(i, 'powod'));
    const pliki = ui.pliki(i, 'dowody');
    if (!powod || !pliki.length) return i.reply(ODP('Uzupełnij **opis** i dodaj **dowód**.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await LegitVote.updateOne({ _id: glos._id }, { reason: powod, dueAt: null });
    const wiersze = [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Opis', ui.code(powod), e('info'))];
    const proofs = await proofy.zapisz(i.guild, 'Reakcja „nie legit”', wiersze, pliki, { user: i.user });
    await LegitVote.updateOne({ _id: glos._id }, { proofs });
    await usunPytanie(i.guild, glos);
    await log(i.guild, 'lc', 'Reakcja „nie legit”', [...wiersze, ui.row('Dowód', proofy.linki(proofs), e('obraz'))], { user: i.user, color: ui.KOLORY.err, rows: [ui.buttons(ui.button(`lg:del:${userId}`, 'Usuń reakcję', e('kosz')))] });
    return i.editReply(ui.forReply(ODP('Dziękujemy. Administracja **zweryfikuje** Twój dowód.')));
  }
  // administracja: reakcja bez pokrycia znika
  if (akcja === 'del') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const glos = await LegitVote.findOneAndDelete({ guildId: i.guildId, userId, vote: 'nie' }).lean();
    if (!glos) return i.reply(ODP('Ta reakcja została już **usunięta**.', 'info'));
    await i.reply(ODP(`Reakcja <@${userId}> została **usunięta**.`));
    await zdejmij(await wiadomoscPanelu(i.guild), 'nie', userId);
    await log(i.guild, 'lc', 'Usunięta reakcja', [ui.row('Osoba', `<@${userId}>`, e('osoba')), ui.row('Usuwa', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    return licznik(i.guild);
  }
  return null;
}

// ───────────── AUTOMATY ─────────────
// czas minął bez dowodu → reakcja znika i leci przerwa
async function bezDowodu(guild, glos) {
  const g = await LegitVote.findOneAndDelete({ _id: glos._id, dueAt: { $ne: null } }).lean();
  if (!g) return;
  await usunPytanie(guild, g);
  await zdejmij(await wiadomoscPanelu(guild), 'nie', g.userId);
  const member = await guild.members.fetch(g.userId).catch(() => null);
  if (!member || !PRZERWA) return;
  const powod = 'Reakcja „nie legit” bez dowodu';
  const wiersze = [ui.row('Powód', ui.code(powod), e('info')), ui.row('Do', ui.ts((Date.now() + PRZERWA) / 1000, 'f'), e('zegar'))];
  const ok = KARY.timeout.moze(member) && (await KARY.timeout.zrob(member, powod, PRZERWA).then(() => true, (err) => console.error('⚠️ Przerwa za reakcję:', err.message)));
  if (ok) await member.send(ui.panel({ title: KARY.timeout.tytul, blocks: [wiersze.join('\n')], footer: TX.title })).catch(() => {});
  await log(guild, 'kary', ok ? KARY.timeout.tytul : 'Brak dowodu', [ui.row('Osoba', kto(member.user), e('osoba')), ...(ok ? wiersze : wiersze.slice(0, 1))], { user: member.user, color: ui.KOLORY.err });
}
async function tick(guild) {
  for (const g of await LegitVote.find({ guildId: guild.id, dueAt: { $ne: null, $lte: new Date() } }).limit(50).lean()) await bezDowodu(guild, g).catch((err) => console.error('⚠️ Reakcja bez dowodu:', err.message));
}
async function onReady(client) {
  for (const guild of client.guilds.cache.values()) {
    const msg = await wiadomoscPanelu(guild);
    if (msg) await wyrownaj(msg).catch((err) => console.error('⚠️ Reakcje pod panelem:', err.message));
  }
}

module.exports = { name: 'zaznacz reakcje', prefix: 'lg', handle, tick, onReady, events: { messageReactionAdd, messageReactionRemove } };
