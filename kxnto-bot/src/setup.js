// 💙 kxnto™︲/setup – role, kategorie i kanały w stylu marki, uprawnienia, kategorie ticketów, liczniki i panele.
// Wszystko ląduje w MongoDB (kolekcja guilds). Drugi /setup niczego nie dubluje: znajduje swoje rzeczy po ID z bazy
// albo po nazwie i tylko poprawia uprawnienia, rodzica i nazwę.
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const state = require('./state.js');
const { channelName, categoryName, roleName } = require('./style/symbols.js');
const registry = require('./panels/registry.js');

const P = PermissionFlagsBits;
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions, P.UseExternalEmojis];
const BEZ_PISANIA = [P.SendMessages, P.AddReactions, P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads];

// kto widzi kategorie ticketów (oprócz autora ticketu, którego bot dodaje sam)
const TICKET_ROLE = {
  tkBot: ['admin', 'developer', 'seller', 'seniorSeller', 'mod', 'support'],
  tkStrona: ['admin', 'developer', 'seller', 'seniorSeller', 'mod', 'support'],
  tkGrafika: ['admin', 'grafik', 'seller', 'seniorSeller', 'mod', 'support'],
  tkInne: ['admin', 'developer', 'grafik', 'seller', 'seniorSeller', 'mod', 'support'],
  tkPomoc: ['admin', 'support', 'mod', 'developer', 'grafik', 'seller', 'seniorSeller'],
  tkWspolpraca: ['admin', 'mod'],
  tkOszust: ['admin', 'mod', 'support'],
};
// kogo pingować przy otwarciu ticketu (rola działu)
const TICKET_PING = {
  tkBot: ['developer', 'seller', 'seniorSeller'], tkStrona: ['developer', 'seller', 'seniorSeller'], tkGrafika: ['grafik', 'seller', 'seniorSeller'],
  tkInne: ['seller', 'seniorSeller', 'developer'], tkPomoc: ['support'], tkWspolpraca: ['admin'], tkOszust: ['mod', 'support'],
};
const SPRZEDAWCY = [...config.team.sellerRanks, 'mod'];
const ZESPOL = [...new Set([...SPRZEDAWCY, 'support', 'realizator'])];

async function rola(guild, def, roles, wynik) {
  const nazwa = roleName(def.name);
  const ist = (roles[def.key] && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === nazwa || r.name === def.name);
  if (ist) {
    roles[def.key] = ist.id;
    if (ist.name !== nazwa && ist.editable) await ist.setName(nazwa, `${config.name} – /setup`).catch(() => {});
    return ist;
  }
  const r = await guild.roles.create({ name: nazwa, colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: Boolean(def.hoist), reason: `${config.name} – /setup` });
  roles[def.key] = r.id;
  wynik.role += 1;
  return r;
}

// uprawnienia wg typu kanału
function uprawnienia(guild, typ, role, botId, extra = []) {
  const everyone = guild.roles.everyone.id;
  const r = (k) => role[k];
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.ManageChannels, P.ManageMessages, P.ManageRoles] };
  const dla = (klucze, allow, deny = []) => klucze.filter(r).map((k) => ({ id: r(k), allow, ...(deny.length ? { deny } : {}) }));
  const admin = dla(['admin'], [...WIDZI, ...PISZE, P.ManageMessages]);
  const zablokowany = r('blacklisted') ? [{ id: r('blacklisted'), deny: [P.ViewChannel] }] : [];
  switch (typ) {
    case 'start': // widzą wszyscy, nikt nie pisze
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...admin, bot];
    case 'public': // zweryfikowani czytają
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['member'], WIDZI, BEZ_PISANIA), ...zablokowany, ...admin, bot];
    case 'write': // zweryfikowani piszą
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['member'], [...WIDZI, ...PISZE]), ...zablokowany, ...admin, bot];
    case 'lc': // legit checki – piszą zweryfikowani (bot pilnuje wzoru), bez reakcji
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['member'], [...WIDZI, P.SendMessages, P.AttachFiles], [P.AddReactions, P.CreatePublicThreads, P.CreatePrivateThreads]), ...zablokowany, ...admin, bot];
    case 'partner': // partnerstwa – wszyscy czytają, reklamy wrzucają tylko realizatorzy
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['member'], WIDZI, BEZ_PISANIA), ...zablokowany, ...dla(['realizator'], [...WIDZI, ...PISZE]), ...admin, bot];
    case 'realizator': // panel realizatora – tylko realizatorzy (czytają)
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['realizator'], WIDZI, BEZ_PISANIA), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'realizatorWrite':
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['realizator'], [...WIDZI, ...PISZE]), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'staff':
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(ZESPOL, WIDZI, BEZ_PISANIA), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'staffWrite':
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(ZESPOL, [...WIDZI, ...PISZE]), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'seller': // kanały sprzedawców – czytają (panel sprzedawcy, rozliczenia)
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(SPRZEDAWCY, WIDZI, BEZ_PISANIA), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'sellerWrite':
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(SPRZEDAWCY, [...WIDZI, ...PISZE]), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'admin': // administracja czyta (panele, logi) – pisze tylko bot
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['admin'], WIDZI, BEZ_PISANIA), ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'adminWrite':
      return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'owner': // panel ownera – tylko właściciel (właściciel serwera widzi wszystko i tak)
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(['admin'], [], [P.ViewChannel]), ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    case 'ticket': // kategoria ticketów – widzą wybrane role (+ autor, dodawany przy tworzeniu)
      return [{ id: everyone, deny: [P.ViewChannel] }, ...dla(extra.filter((k) => k !== 'admin'), [...WIDZI, ...PISZE]), ...admin, ...dla(['owner'], [...WIDZI, ...PISZE]), bot];
    default:
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...admin, bot];
  }
}

async function kanal(guild, { key, nazwa, stare = [], typ, parent, rodzaj = ChannelType.GuildText, extra }, mapa, wynik, role) {
  const perms = uprawnienia(guild, typ, role, guild.client.user.id, extra);
  let ch = mapa[key] && (await guild.channels.fetch(mapa[key]).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && [nazwa, ...stare].includes(c.name) && (rodzaj === ChannelType.GuildCategory || c.parentId === (parent || null)));
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: perms, reason: `${config.name} – /setup` });
    wynik.kanaly += 1;
  } else {
    if (parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    await ch.permissionOverwrites.set(perms, `${config.name} – /setup`).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  }
  mapa[key] = ch.id;
  return ch;
}

async function setup(guild, { panele = true } = {}) {
  const s = await state.wczytaj(guild.id); // świeże dane z bazy
  const roles = { ...s.roles };
  const categories = { ...s.categories };
  const channels = { ...s.channels };
  const wynik = { role: 0, kanaly: 0, panele: 0 };

  for (const def of config.roles) await rola(guild, def, roles, wynik);
  await state.zapiszMapy(guild.id, { roles }); // zapis po rolach – jak coś padnie dalej, drugi /setup ich nie zdubluje

  const liczniki = require('./services/liczniki.js');
  for (const kat of config.categories) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.name), typ: kat.type, rodzaj: ChannelType.GuildCategory }, categories, wynik, roles);
    for (const c of kat.channels) {
      const nazwa = c.counter ? await liczniki.nazwa(guild.id, c) : channelName(c.emoji, c.name);
      const ch = await kanal(guild, { key: c.key, nazwa, stare: [channelName(c.emoji, c.name)], typ: c.type, parent: k.id }, channels, wynik, roles);
      if (c.counter && ch.name !== nazwa) await ch.setName(nazwa).catch(() => {});
    }
  }
  for (const tk of config.ticketCategories)
    await kanal(guild, { key: tk.key, nazwa: categoryName(`Tickety ${tk.name}`), typ: 'ticket', rodzaj: ChannelType.GuildCategory, extra: TICKET_ROLE[tk.key] || ['admin'] }, categories, wynik, roles);
  await state.zapiszMapy(guild.id, { categories, channels });

  if (config.botNick && guild.members.me && guild.members.me.nickname !== config.botNick) await guild.members.me.setNickname(config.botNick).catch(() => {});

  if (panele)
    for (const [klucz, kanalKlucz] of Object.entries(config.panels || {})) {
      const ch = channels[kanalKlucz] && (await guild.channels.fetch(channels[kanalKlucz]).catch(() => null));
      if (!ch || !registry.builder(klucz)) continue;
      const msg = await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      if (msg) wynik.panele += 1;
    }
  return wynik;
}

module.exports = { setup, uprawnienia, TICKET_ROLE, TICKET_PING };
