// 🐒 JungleExchange︲BLACKLISTA I OSZUŚCI: /blacklista i /oszust → karta na #blacklista / #oszuści (kto, od kiedy, za co) z trzema przyciskami:
// usunięcie wpisu (moderacja), dowody i „Odwołaj Się” (tylko osoba z karty – otwiera ticket z odwołaniem).
// Osoba z listy traci rangę Zweryfikowany i dostaje „Blacklista” albo „Oszust” (config.blacklist.onJoin) – także wtedy, gdy wejdzie jeszcze raz.
// Zdjęcie z listy oddaje dostęp.
// Na dole obu kanałów zawsze wisi panel „Sprawdź Osobę” (z listy albo po ID), a na #zgłoś-oszusta osobny: „Zgłoś Oszusta” → formularz z dowodami → ticket.
// Na takim tickecie moderacja ma w Ustawieniach „Dodaj Na Listę Oszustów” (powód i dowody idą ze zgłoszenia).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const sticky = require('../services/sticky.js');
const proofy = require('../services/proofy.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Blacklist } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
// kanał i rola każdej listy
const LISTY = {
  blacklist: { nazwa: config.texts.blacklist.title, kanal: 'blacklist', rola: 'blacklisted', usun: 'Usuń Blacklistę' },
  oszust: { nazwa: config.texts.scam.title, kanal: 'scam', rola: 'scammer', usun: 'Usuń Oszusta' },
};
const naLiscie = (guildId, userId) => Blacklist.find({ guildId, userId }).lean();

// ───────────── PANELE „SPRAWDŹ OSOBĘ” ─────────────
const TX = config.texts.check;
const ZG = config.texts.report;
for (const { kanal } of Object.values(LISTY)) {
  const tx = config.texts[kanal].panel;
  registry.register(kanal, async () =>
    ui.panel({
      title: tx.title,
      blocks: [ui.zaczepka(tx, kanal === 'scam' ? 'oszust' : 'zakaz')],
      rows: [ui.buttons(ui.button('bl:kto', TX.button, e('lupa')), kanal === 'scam' ? ui.button('bl:zglos', TX.report, e('oszust')) : null)],
      banner: kanal,
      footer: tx.title,
    }),
  );
}
registry.register('report', async () =>
  ui.panel({
    title: ZG.title,
    blocks: [ui.zaczepka(ZG, 'oszust')],
    rows: [ui.buttons(ui.button('bl:zglos', ZG.button, e('oszust'))), ui.buttons(ui.button('bl:kto', TX.button, e('lupa')))],
    banner: 'report',
    footer: ZG.title,
  }),
);
const okienkoOsoby = () =>
  ui.modal('bl:ktoM', TX.button, [
    { id: 'osoba', label: 'Osoba Z Serwera', type: 'user', placeholder: 'Wybierz osobę...', required: false },
    { id: 'id', label: 'Albo ID (Gdy Nie Ma Tu Tej Osoby)', placeholder: 'np. 123456789012345678', required: false, max: 25 },
  ]);
async function sprawdz(i) {
  const wpisane = ui.wartosc(i, 'id');
  const id = wpisane ? /^<?@?!?(\d{17,20})>?$/.exec(wpisane)?.[1] : ui.osoby(i, 'osoba')[0];
  if (!id) return i.reply(ODP(wpisane ? TX.badId : TX.empty, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const wpisy = await naLiscie(i.guildId, id);
  if (!wpisy.length) return i.editReply(ui.forReply(ui.notice(ui.fill(TX.clean, { user: `<@${id}>` }), 'ok', TX.title)));
  const user = await i.client.users.fetch(id).catch(() => null);
  const bloki = wpisy.flatMap((b, n) => [
    n ? 'sep' : null,
    {
      text: [ui.row('Osoba', `<@${id}>`, e('osoba')), ui.row('Lista', ui.code(LISTY[b.kind].nazwa), e('zakaz')), ui.row('Powód', ui.code(b.reason), e('info')), ui.row('Data', ui.ts(b.createdAt, 'd'), e('kalendarz'))].join('\n'),
      thumbnail: n ? undefined : user?.displayAvatarURL({ size: 256 }),
    },
  ]);
  const dowody = wpisy.filter((b) => b.proofs?.length).map((b) => ui.button(`bl:dowody:${b.kind}:${id}`, wpisy.length > 1 ? `Dowody - ${LISTY[b.kind].nazwa}` : 'Zobacz Dowody', e('dowod')));
  return i.editReply(ui.forReply(ui.panel({ title: TX.title, blocks: bloki, rows: dowody.length ? [ui.buttons(...dowody)] : [], ephemeral: true, color: ui.KOLORY.err })));
}

// ───────────── KARTA ─────────────
async function karta(guild, b) {
  const L = LISTY[b.kind];
  const user = await guild.client.users.fetch(b.userId).catch(() => null);
  const przycisk = (akcja, label, ikona) => ui.button(`bl:${akcja}:${b.kind}:${b.userId}`, label, e(ikona));
  return ui.panel({
    title: L.nazwa,
    blocks: [
      {
        text: [ui.row('Użytkownik', `<@${b.userId}>`), ui.row('ID', ui.code(b.userId)), ui.row('Data Dodania', ui.ts(b.createdAt, 'd')), ui.row('Powód', ui.code(b.reason))].join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: [ui.buttons(przycisk('del', L.usun, 'nie'), przycisk('dowody', 'Dowody', 'info'), przycisk('odwolaj', 'Odwołaj Się', 'pinezka'))],
    banner: L.kanal,
    footer: { dopisek: `Wystawione przez ${ui.doslownie(ui.clean(b.addedByTag))}` },
  });
}
async function wiadomosc(guild, b) {
  const ch = b.channelId && (await guild.channels.fetch(b.channelId).catch(() => null));
  return ch && b.messageId ? ch.messages.fetch(b.messageId).catch(() => null) : null;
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
  if (!rola) return 'Brak rangi - wpisz /setup';
  // te rangi dają dostęp do kanałów, więc muszą zniknąć (samo dołożenie rangi niczego by nie zasłoniło)
  const dostep = ['member'].map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r));
  if (dostep.length) await member.roles.remove(dostep, powod).catch(blad);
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
  const uzytkownik = ids.roleId(guild.id, 'member');
  if (!uzytkownik || (await naLiscie(guild.id, userId)).length) return null;
  await member.roles.add(uzytkownik, 'Zdjęcie z listy').catch(() => {});
  return require('./client.js').nadajRangi(guild, userId, true); // ranga za wydaną kwotę wraca
}

// ───────────── DODAJ / USUŃ ─────────────
// pliki = nowe screeny (idą na #dowody) • proofs = dowody, które już tam są (ze zgłoszenia)
async function dodaj(guild, { kind, user, reason, pliki = [], proofs = [], by }) {
  const L = LISTY[kind];
  const osoba = ui.row('Osoba', kto(user), e('osoba'));
  const dodaje = ui.row('Dodaje', `<@${by.id}>`, e('korona'));
  const dowody = await proofy.zapisz(guild, 'Dowody', [osoba, ui.row('Lista', ui.code(L.nazwa), e('zakaz')), ui.row('Powód', ui.code(reason), e('info')), dodaje], pliki, { user });
  dowody.push(...proofs);
  const b = await Blacklist.findOneAndUpdate(
    { guildId: guild.id, userId: user.id, kind },
    { $set: { tag: user.username, reason, addedBy: by.id, addedByTag: by.username }, ...(dowody.length ? { $push: { proofs: { $each: dowody } } } : {}) },
    { upsert: true, returnDocument: 'after', runValidators: true },
  ).lean();
  const id = ids.channelId(guild.id, L.kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    // ta sama osoba drugi raz = poprawiona karta, a nie druga
    const stara = await wiadomosc(guild, b);
    if (stara) await ui.edytuj(stara, await karta(guild, b));
    else await Blacklist.updateOne({ _id: b._id }, { messageId: (await ch.send(await karta(guild, b))).id, channelId: ch.id });
    sticky.poWiadomosci(ch, L.kanal, 1500);
  }
  const kara = await ukarz(guild, b);
  await log(guild, 'kary', L.nazwa, [osoba, ui.row('Powód', ui.code(reason), e('info')), dowody.length ? ui.row('Dowody', proofy.linki(dowody), e('dowod')) : null, ui.row('Kara', ui.code(kara), e('mlotek')), dodaje], { user, color: ui.KOLORY.err });
}
async function usun(guild, userId, kind, byId) {
  const b = await Blacklist.findOneAndDelete({ guildId: guild.id, userId, kind }).lean();
  if (!b) return ODP('Tej osoby **już nie ma** na __liście__.', 'info');
  await (await wiadomosc(guild, b))?.delete().catch(() => {});
  await oddajDostep(guild, userId, kind);
  await log(guild, 'kary', `${LISTY[kind].nazwa} - Zdjęcie`, [ui.row('Osoba', `<@${userId}> ${ui.code(b.tag || userId)}`, e('osoba')), ui.row('Zdejmuje', `<@${byId}>`, e('korona'))], { color: ui.KOLORY.ok });
  return ODP(`<@${userId}> **nie jest** już na __liście__.`);
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, kind, userId] = i.customId.split(':');
  if (akcja === 'kto') return i.showModal(okienkoOsoby());
  if (akcja === 'ktoM') return sprawdz(i);
  if (akcja === 'zgM') return zeZgloszenia(i);
  if (akcja === 'zglos') return tickets.pokazFormularz(i, 'oszust');
  if (!LISTY[kind]) return null;
  if (akcja === 'del') {
    if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await usun(i.guild, userId, kind, i.user.id)));
  }
  if (akcja === 'dowody') {
    await i.deferReply({ flags: ui.EPH });
    const b = await Blacklist.findOne({ guildId: i.guildId, userId, kind }).lean();
    const p = b?.proofs?.length && (await proofy.widok(i.guild, b.proofs, 'Dowody'));
    return i.editReply(ui.forReply(p || ODP('Do tego wpisu **nie ma** żadnych __dowodów__.', 'info')));
  }
  if (akcja !== 'odwolaj') return null;
  if (i.user.id !== userId) return i.reply(ODP(`**Odwołać się** może tylko <@${userId}>.`, 'err'));
  return tickets.pokazFormularz(i, 'odwolanie', { refId: kind });
}
// na tickecie z odwołaniem od razu widać, czego ono dotyczy
tickets.rejestrujTyp('odwolanie', {
  wiersze: async (t) => {
    const b = LISTY[t.refId] && (await Blacklist.findOne({ guildId: t.guildId, userId: t.userId, kind: t.refId }).lean());
    return [...(b ? [{ label: 'Lista', value: LISTY[b.kind].nazwa }, { label: 'Powód', value: b.reason }] : []), ...t.answers];
  },
});

// zgłoszenie → wpis na liście jednym okienkiem: osoba (z serwera albo po ID) i powód, a dowody bierze z ticketa
const odpowiedz = (t, label) => t.answers.find((a) => a.label === label)?.value || '';
const pytanie = (id) => config.tickets.types.find((x) => x.id === 'oszust').questions.find((q) => q.id === id);
const zFormularza = (t, id) => odpowiedz(t, pytanie(id).short || pytanie(id).label);
tickets.rejestrujTyp('oszust', {
  opcje: (i) => (ids.isMod(i.member) ? [{ label: TX.add, description: 'Powód i dowody ze zgłoszenia', value: 'scam', emoji: e('oszust') }] : []),
  opcja: {
    scam(i, t) {
      if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
      return i.showModal(
        ui.modal('bl:zgM', TX.add, [
          { id: 'osoba', label: 'Osoba Z Serwera', type: 'user', required: false },
          { id: 'id', label: 'Albo ID (Gdy Nie Ma Tu Tej Osoby)', placeholder: 'np. 123456789012345678', value: /\d{17,20}/.exec(zFormularza(t, 'kto'))?.[0], required: false, max: 25 },
          { id: 'powod', label: 'Powód', placeholder: 'np. wpłata i cisza', value: zFormularza(t, 'opis').replace(/\s+/g, ' ').slice(0, 300), max: 300 },
        ]),
      );
    },
  },
});
async function zeZgloszenia(i) {
  if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  const wpisane = ui.wartosc(i, 'id');
  const id = ui.osoby(i, 'osoba')[0] || /^<?@?!?(\d{17,20})>?$/.exec(wpisane)?.[1];
  if (!id) return i.reply(ODP(wpisane ? TX.badId : TX.empty, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const user = await i.client.users.fetch(id).catch(() => null);
  const stop = !user ? TX.badId : await nieMozna(i, user);
  if (stop) return i.editReply(ui.forReply(ODP(stop, 'err')));
  const t = await tickets.zKanalu(i.channelId);
  await dodaj(i.guild, { kind: 'oszust', user, reason: ui.clean(ui.wartosc(i, 'powod')) || 'Oszustwo', proofs: (t?.proofs || []).map(({ url, name }) => ({ url, name })), by: i.user });
  if (t) await i.channel.send(ui.info([ui.quote(TX.thanks, e('oszust'))], { title: 'Oszust Złapany', footer: 'Ticket', top: `<@${t.userId}>`, mentions: { users: [t.userId] } })).catch(() => {});
  return i.editReply(ui.forReply(ODP(`<@${user.id}> **trafia** na __listę__!`)));
}
// siebie, botów i naszej ekipy nie da się wpisać
async function nieMozna(i, user) {
  if (user.id === i.user.id || user.bot) return 'Tej osoby **nie dodasz** na __listę__.';
  const member = await i.guild.members.fetch(user.id).catch(() => null);
  return member && ids.isTeam(member) ? 'Ta osoba jest w **naszym zespole**. Najpierw zabierz jej __rangę__.' : null;
}

// ───────────── /blacklista i /oszust ─────────────
// ta sama budowa: dodaj (osoba, powód, do 3 dowodów) | usun (osoba)
const poleOsoby = (o) => o.setName('osoba').setDescription('Kto? (można wkleić ID)').setRequired(true);
const komenda = (k) =>
  k
    .addSubcommand((s) => ['dowod1', 'dowod2', 'dowod3'].reduce((x, n) => x.addAttachmentOption((o) => o.setName(n).setDescription('Screen albo film')), s.setName('dodaj').setDescription('Dodaje osobę na listę').addUserOption(poleOsoby).addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300))))
    .addSubcommand((s) => s.setName('usun').setDescription('Zdejmuje osobę z listy').addUserOption(poleOsoby));
async function zKomendy(i, kind) {
  const user = i.options.getUser('osoba');
  if (i.options.getSubcommand() === 'usun') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await usun(i.guild, user.id, kind, i.user.id)));
  }
  const stop = await nieMozna(i, user);
  if (stop) return i.reply(ODP(stop, 'err'));
  const reason = ui.clean(i.options.getString('powod'));
  if (!reason) return i.reply(ODP('**Wpisz** powód.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const pliki = ['dowod1', 'dowod2', 'dowod3'].map((n) => i.options.getAttachment(n)).filter(Boolean).map((a) => ({ url: a.url, name: a.name, size: a.size }));
  await dodaj(i.guild, { kind, user, reason, pliki, by: i.user });
  return i.editReply(ui.forReply(ODP(`<@${user.id}> **trafia** na __listę__!`)));
}

// ktoś z listy wchodzi na serwer → kara jeszcze raz
async function guildMemberAdd(member) {
  for (const b of await naLiscie(member.guild.id, member.id)) {
    const kara = await ukarz(member.guild, b);
    await log(member.guild, 'kary', 'Wejście Osoby Z Listy', [ui.row('Osoba', kto(member.user), e('osoba')), ui.row('Lista', ui.code(LISTY[b.kind].nazwa), e('zakaz')), ui.row('Powód', ui.code(b.reason), e('info')), ui.row('Kara', ui.code(kara), e('mlotek'))], { user: member.user, color: ui.KOLORY.err });
  }
}

// ktoś z administracji pisze na kanale → panel wraca na dół
async function messageCreate(msg) {
  const L = msg.guild && !msg.author?.bot && Object.values(LISTY).find((l) => ids.channelId(msg.guild.id, l.kanal) === msg.channelId);
  if (L) sticky.poWiadomosci(msg.channel, L.kanal);
}

module.exports = { name: 'blacklista', prefix: 'bl', handle, events: { guildMemberAdd, messageCreate }, naLiscie, zKomendy, komenda };
