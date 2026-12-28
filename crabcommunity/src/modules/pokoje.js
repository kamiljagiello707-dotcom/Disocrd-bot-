// 🦀 CrabCommunity︲WŁASNE POKOJE: wejście na „Stwórz Pokój” = własny kanał głosowy z panelem na jego czacie (nazwa, limit, kłódka, wpuszczanie…).
// Pusty pokój znika od razu, a po restarcie bot sprząta te, które opustoszały, gdy był wyłączony. Nazwa i limit wracają przy następnym pokoju.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const filtr = require('../services/filtr.js');
const state = require('../state.js');
const ustawienia = require('../services/ustawienia.js');
const { oznacz } = require('../services/moderacja.js');
const { ChannelType, PermissionFlagsBits: P } = require('../lib.js');
const { Room, RoomPref } = require('../db/models');

const { e } = ui;
const R = config.rooms;
const TX = config.texts.rooms;
const POWOD = 'Własny pokój';
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

// ───────────── PANEL NA CZACIE POKOJU ─────────────
const panel = (r) =>
  ui.panel({
    title: TX.title,
    blocks: [[ui.quote(ui.fill(TX.body, { user: `<@${r.ownerId}>` }), e('pokoj')), '', ui.cta(TX.cta)].join('\n')],
    rows: [
      ui.select('pk:opt', TX.placeholder, [
        { label: 'Nazwa Pokoju', description: 'Wpisz własną', value: 'nazwa', emoji: e('olowek') },
        { label: 'Limit Osób', description: 'Ile osób może wejść', value: 'limit', emoji: e('osoby') },
        r.locked ? { label: 'Otwórz Pokój', description: 'Wejdzie każda osoba', value: 'klodka', emoji: e('otwarta') } : { label: 'Zamknij Pokój', description: 'Wejdą tylko wpuszczone osoby', value: 'klodka', emoji: e('klodka') },
        r.hidden ? { label: 'Pokaż Pokój', description: 'Znowu widać go na liście', value: 'ukryj', emoji: e('oko') } : { label: 'Ukryj Pokój', description: 'Zniknie z listy kanałów', value: 'ukryj', emoji: e('oko_zakryte') },
        { label: 'Wpuść Osobę', description: 'Wejdzie nawet do zamkniętego', value: 'wpusc', emoji: e('nowa_osoba') },
        { label: 'Wyrzuć Osobę', description: 'Wyleci i już nie wróci', value: 'wyrzuc', emoji: e('usun_osobe') },
        { label: 'Oddaj Pokój', description: 'Nowa osoba nim rządzi', value: 'oddaj', emoji: e('korona') },
      ]),
    ],
    mentions: { users: [r.ownerId] },
  });

// ───────────── TWORZENIE I SPRZĄTANIE ─────────────
const nazwaKanalu = (nazwa) => ui.tnij(ui.fill(R.name, { name: nazwa }), 100);
const brzydka = (guildId, t) => filtr.zaproszenia(t).length || filtr.linki(t).length || filtr.zakazane(t, ustawienia.ochrona(guildId).banned);
const ostatnio = new Map(); // kto i kiedy ostatnio dostał pokój – skakanie po kanałach nie zrobi ich dziesiątek
const robie = new Set();
async function stworz(member, wejscie) {
  const { guild } = member;
  if (robie.has(member.id) || Date.now() - (ostatnio.get(member.id) || 0) < 5000) return null;
  robie.add(member.id);
  try {
    const stary = await Room.findOne({ guildId: guild.id, ownerId: member.id }).lean();
    const jest = stary && (await guild.channels.fetch(stary.channelId).catch(() => null));
    if (jest) return await member.voice.setChannel(jest, POWOD).catch(() => {});
    if ((await Room.countDocuments({ guildId: guild.id })) >= R.max) {
      await member.send(ui.info(ui.quote(TX.full, e('info')), { title: 'Własny Pokój' })).catch(() => {});
      return await member.voice.disconnect(POWOD).catch(() => {});
    }
    ostatnio.set(member.id, Date.now());
    const pref = await RoomPref.findOne({ guildId: guild.id, userId: member.id }).lean();
    const nick = brzydka(guild.id, member.displayName) ? member.user.username : member.displayName;
    const nazwa = pref?.name && !brzydka(guild.id, pref.name) ? pref.name : nick;
    // uprawnienia jak na zwykłym głosowym (Pogaduchy) + właściciel, który wejdzie zawsze
    const { uprawnienia } = require('../setup.js');
    const ch = await guild.channels.create({
      name: nazwaKanalu(nazwa),
      type: ChannelType.GuildVoice,
      parent: wejscie.parentId || undefined,
      userLimit: pref?.limit || 0,
      permissionOverwrites: [...uprawnienia(guild, 'voice', state.get(guild.id).roles, guild.client.user.id), { id: member.id, allow: [P.ViewChannel, P.Connect, P.Speak, P.SendMessages, P.ReadMessageHistory] }],
      reason: POWOD,
    });
    oznacz(ch.id); // bez wpisu „nowy kanał” w logach
    const r = await Room.create({ guildId: guild.id, channelId: ch.id, ownerId: member.id });
    const ok = await member.voice.setChannel(ch, POWOD).then(() => true, () => false);
    if (!ok) return await usun(guild, r); // osoba zdążyła wyjść
    const msg = await ch.send(panel(r)).catch((err) => console.error('⚠️ Panel pokoju:', err.message));
    if (msg) await Room.updateOne({ _id: r._id }, { panelId: msg.id });
    return ch;
  } finally {
    robie.delete(member.id);
  }
}
async function usun(guild, r) {
  const ch = await guild.channels.fetch(r.channelId).catch(() => null);
  if (ch) {
    oznacz(ch.id);
    await ch.delete(POWOD).catch((err) => console.error('⚠️ Usuwanie pokoju:', err.message));
  }
  await Room.deleteOne({ _id: r._id });
}
const puste = (ch) => ![...(ch?.members?.values() || [])].some((m) => !m.user.bot);
async function voiceStateUpdate(stary, nowy) {
  const guild = nowy.guild;
  if (stary.channelId === nowy.channelId) return;
  if (nowy.channelId && nowy.channelId === ids.channelId(guild.id, 'createRoom') && nowy.member && !nowy.member.user.bot) await stworz(nowy.member, nowy.channel);
  if (!stary.channelId) return;
  const r = await Room.findOne({ channelId: stary.channelId }).lean();
  if (r && puste(guild.channels.cache.get(stary.channelId))) await usun(guild, r);
}
// po restarcie i raz na minutę: pokoje puste albo skasowane ręcznie znikają z serwera i z bazy, a osoby czekające na „Stwórz Pokój” dostają swój
async function sprzataj(guild) {
  for (const r of await Room.find({ guildId: guild.id }).lean()) {
    const ch = await guild.channels.fetch(r.channelId).catch((err) => (err.code === 10003 || err.status === 404 ? 'brak' : null));
    if (ch === 'brak') await Room.deleteOne({ _id: r._id });
    else if (ch && puste(ch) && Date.now() - new Date(r.createdAt).getTime() > 15000) await usun(guild, r);
  }
  const wejscie = guild.channels.cache.get(ids.channelId(guild.id, 'createRoom'));
  for (const m of wejscie?.members?.values() || []) if (!m.user.bot) await stworz(m, wejscie);
}

// ───────────── ZMIANY ─────────────
const zmianyNazwy = new Map(); // kanał → [kiedy] (Discord pozwala na 2 zmiany na 10 min)
function mozeNazwe(id) {
  const lista = (zmianyNazwy.get(id) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
  zmianyNazwy.set(id, lista);
  return lista.length < 2 && lista.push(Date.now());
}
const zapamietaj = (i, dane) => RoomPref.updateOne({ guildId: i.guildId, userId: i.user.id }, dane, { upsert: true });
// pokój z kanału, na którym ktoś klika; właściciel wyszedł → rządzi osoba, która dalej w nim siedzi
async function moj(i) {
  const r = await Room.findOne({ channelId: i.channelId }).lean();
  if (!r) return { stop: TX.gone };
  if (r.ownerId === i.user.id) return { r, ch: i.channel };
  const wSrodku = (id) => i.channel?.members?.has(id);
  if (wSrodku(r.ownerId) || !wSrodku(i.user.id)) return { stop: ui.fill(TX.onlyOwner, { user: `<@${r.ownerId}>` }) };
  await przekaz(i.channel, r, i.user.id);
  return { r: { ...r, ownerId: i.user.id }, ch: i.channel };
}
async function odswiez(ch, r) {
  const msg = r.panelId && (await ch.messages.fetch(r.panelId).catch(() => null));
  if (msg) await ui.edytuj(msg, panel(r)).catch(() => {});
}
async function przekaz(ch, r, komu) {
  await ch.permissionOverwrites.edit(komu, { ViewChannel: true, Connect: true, Speak: true, SendMessages: true, ReadMessageHistory: true }, { reason: POWOD });
  await Room.updateOne({ _id: r._id }, { ownerId: komu });
  await odswiez(ch, { ...r, ownerId: komu });
}
const OKIENKA = {
  nazwa: () => ui.modal('pk:nazwaM', 'Nazwa Pokoju', [{ id: 'nazwa', label: 'Nowa Nazwa', placeholder: 'np. Wieczorne granie', max: 60 }]),
  limit: () => ui.modal('pk:limitM', 'Limit Osób', [{ id: 'limit', label: 'Ile Osób Może Wejść?', placeholder: 'od 1 do 99 (0 = bez limitu)', max: 2 }]),
  wpusc: () => ui.modal('pk:wpuscM', 'Wpuść Osobę', [{ id: 'osoba', label: 'Kogo Wpuścić?', type: 'user' }]),
  wyrzuc: () => ui.modal('pk:wyrzucM', 'Wyrzuć Osobę', [{ id: 'osoba', label: 'Kogo Wyrzucić?', type: 'user' }]),
  oddaj: () => ui.modal('pk:oddajM', 'Oddaj Pokój', [{ id: 'osoba', label: 'Kto Będzie Rządzić?', type: 'user' }]),
};
async function zmien(i, co, r, ch) {
  if (co === 'nazwaM') {
    const nazwa = ui.clean(ui.wartosc(i, 'nazwa'));
    if (!nazwa || brzydka(i.guildId, nazwa)) return ODP('**Taka nazwa** tu __nie przejdzie__.', 'err');
    if (!mozeNazwe(ch.id)) return ODP(TX.limit, 'info');
    await ch.setName(nazwaKanalu(nazwa), POWOD);
    await zapamietaj(i, { name: nazwa });
    return ODP(`**Nowa nazwa:** ${ui.code(nazwa)}`);
  }
  if (co === 'limitM') {
    const n = Number(ui.wartosc(i, 'limit'));
    if (!Number.isInteger(n) || n < 0 || n > 99) return ODP('**Limit** wpisz jako liczbę od `0` do `99`.', 'err');
    await ch.setUserLimit(n, POWOD);
    await zapamietaj(i, { limit: n });
    return ODP(n ? `**Limit:** ${ui.code(ui.odm(n, 'osoba', 'osoby', 'osób'))}` : '**Bez limitu** - wejdzie, kto chce.');
  }
  const [osoba] = ui.osoby(i, 'osoba');
  const member = osoba && (await i.guild.members.fetch(osoba).catch(() => null));
  if (!member) return ODP(config.texts.errors.notHere, 'err');
  if (osoba === i.user.id) return ODP(config.texts.errors.self, 'err');
  if (co === 'wpuscM') {
    await ch.permissionOverwrites.edit(osoba, { ViewChannel: true, Connect: true, Speak: true, SendMessages: true }, { reason: POWOD });
    return ODP(`<@${osoba}> **może** już wejść do Twojego __pokoju__.`);
  }
  if (co === 'wyrzucM') {
    if (ids.isTeam(member)) return ODP('**Naszej ekipy** z pokoju __nie wyrzucisz__.', 'err');
    await ch.permissionOverwrites.edit(osoba, { Connect: false }, { reason: POWOD });
    if (ch.members.has(osoba)) await member.voice.disconnect(POWOD).catch(() => {});
    return ODP(`<@${osoba}> **nie wejdzie** już do Twojego __pokoju__.`);
  }
  if (co === 'oddajM') {
    if (!ch.members.has(osoba) || member.user.bot) return ODP(TX.notIn, 'err');
    await przekaz(ch, r, osoba);
    return ODP(`**Teraz** pokojem rządzi <@${osoba}>.`);
  }
  return ODP(config.texts.errors.old, 'info');
}
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  const { r, ch, stop } = await moj(i);
  if (stop) return i.reply(ODP(stop, 'info'));
  const co = akcja === 'opt' ? i.values[0] : akcja;
  if (OKIENKA[co]) {
    await i.showModal(OKIENKA[co]());
    return odswiez(ch, r);
  }
  await i.deferReply({ flags: ui.EPH });
  if (co === 'klodka' || co === 'ukryj') {
    const rola = ids.roleId(i.guildId, 'member');
    const [pole, prawo] = co === 'klodka' ? ['locked', 'Connect'] : ['hidden', 'ViewChannel'];
    if (!rola) return i.editReply(ui.forReply(ODP(config.texts.errors.notSetup, 'err')));
    await ch.permissionOverwrites.edit(rola, { [prawo]: Boolean(r[pole]) }, { reason: POWOD });
    await Room.updateOne({ _id: r._id }, { [pole]: !r[pole] });
    const po = { ...r, [pole]: !r[pole] };
    await odswiez(ch, po);
    return i.editReply(ui.forReply(ODP(co === 'klodka' ? (po.locked ? '**Zamknięte.** Wejdą tylko __wpuszczone osoby__.' : '**Otwarte.** Wejdzie każda __osoba__.') : po.hidden ? '**Pokój** zniknął z __listy kanałów__.' : '**Pokój** znowu widać na __liście kanałów__.')));
  }
  return i.editReply(ui.forReply(await zmien(i, co, r, ch)));
}

const onReady = async (client) => {
  for (const gid of state.guildIds()) if (client.guilds.cache.get(gid)) await sprzataj(client.guilds.cache.get(gid));
};
module.exports = { name: 'własne pokoje', prefix: 'pk', handle, onReady, tick: sprzataj, events: { voiceStateUpdate } };
