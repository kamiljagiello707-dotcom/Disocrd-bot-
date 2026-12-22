// 📢 Reklamuj™︲/setup – role, kategorie i kanały w stylu marki, uprawnienia, cennik startowy, kategorie ticketów, liczniki i panele.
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
const WATKI = [P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads];
const BEZ_PISANIA = [P.SendMessages, P.AddReactions, ...WATKI];
const OBSLUGA = ['mod', 'support'];
const SPRZEDAWCY = ['seller'];
// @everyone / @here na nowych serwerach może wołać każdy – tu pinguje tylko administracja i bot
const BEZ_PINGU = [P.MentionEveryone];

async function rola(guild, def, roles, wynik) {
  const nazwa = roleName(def.name);
  const ist = (roles[def.key] && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === nazwa || r.name === def.name);
  if (ist) {
    roles[def.key] = ist.id;
    if (ist.name !== nazwa && ist.editable) await ist.setName(nazwa, `${config.name} – /setup`).catch(() => {});
    return ist;
  }
  // mentionable: false – inaczej klient mógłby na swoim kanale pingować całe rangi (bot i administracja i tak mogą)
  const r = await guild.roles.create({ name: nazwa, colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: false, ...(def.staff ? { permissions: [P.ModerateMembers] } : {}), reason: `${config.name} – /setup` });
  roles[def.key] = r.id;
  wynik.role += 1;
  return r;
}

// uprawnienia wg typu kanału
function uprawnienia(guild, typ, role, botId, extra = []) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.MentionEveryone, P.ManageChannels, P.ManageMessages, P.ManageRoles] };
  const dla = (klucze, allow, deny = []) => klucze.filter((k) => role[k]).map((k) => ({ id: role[k], allow, ...(deny.length ? { deny } : {}) }));
  const admin = dla(['admin'], [...WIDZI, ...PISZE, P.ManageMessages]);
  const owner = dla(['owner'], [...WIDZI, ...PISZE]);
  const ukryty = { id: everyone, deny: [P.ViewChannel] };
  switch (typ) {
    case 'public': // zweryfikowani czytają
      return [ukryty, ...dla(['member'], WIDZI, BEZ_PISANIA), ...admin, ...owner, bot];
    case 'write': // zweryfikowani piszą
      return [ukryty, ...dla(['member'], [...WIDZI, ...PISZE], BEZ_PINGU), ...admin, ...owner, bot];
    case 'lc': // legit checki – piszą zweryfikowani (bot pilnuje wzoru), bez reakcji
      return [ukryty, ...dla(['member'], [...WIDZI, P.SendMessages, P.AttachFiles], [P.AddReactions, ...WATKI, ...BEZ_PINGU]), ...admin, ...owner, bot];
    case 'ad': // własny kanał klienta: wszyscy czytają, pisze klient (extra = jego ID), ale bez pingów
      return [ukryty, ...dla(['member'], WIDZI, BEZ_PISANIA), ...dla(OBSLUGA, [...WIDZI, ...PISZE]), ...extra.map((id) => ({ id, allow: [...WIDZI, ...PISZE], deny: [...WATKI, ...BEZ_PINGU] })), ...admin, ...owner, bot];
    case 'team': // obsługa i sprzedawcy czytają
      return [ukryty, ...dla([...OBSLUGA, ...SPRZEDAWCY], WIDZI, BEZ_PISANIA), ...admin, ...owner, bot];
    case 'teamWrite':
      return [ukryty, ...dla([...OBSLUGA, ...SPRZEDAWCY], [...WIDZI, ...PISZE]), ...admin, ...owner, bot];
    case 'seller': // panel sprzedawcy i rozliczenia
      return [ukryty, ...dla([...SPRZEDAWCY, 'mod'], WIDZI, BEZ_PISANIA), ...admin, ...owner, bot];
    case 'staff': // obsługa czyta (dowody, zmiany w reklamach)
      return [ukryty, ...dla(OBSLUGA, WIDZI, BEZ_PISANIA), ...admin, ...owner, bot];
    case 'admin': // administracja czyta (panele, logi) – pisze tylko bot
      return [ukryty, ...dla(['admin'], WIDZI, BEZ_PISANIA), ...owner, bot];
    case 'adminWrite':
      return [ukryty, ...admin, ...owner, bot];
    case 'ticket': // kategoria ticketów – widzą wybrane role (+ autor, dodawany przy tworzeniu)
      return [ukryty, ...dla(extra.filter((k) => k !== 'admin'), [...WIDZI, ...PISZE], BEZ_PINGU), ...admin, ...owner, bot];
    default: // start: widzą wszyscy, nikt nie pisze
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...admin, ...owner, bot];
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
    await kanal(guild, { key: tk.key, nazwa: categoryName(tk.name), typ: 'ticket', rodzaj: ChannelType.GuildCategory, extra: tk.roles || ['admin'] }, categories, wynik, roles);
  await state.zapiszMapy(guild.id, { categories, channels });
  await require('./modules/cennik.js').zapewnij(guild.id); // ceny startowe z config.js (tylko za pierwszym razem)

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

module.exports = { setup, uprawnienia };
