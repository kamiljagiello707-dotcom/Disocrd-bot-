// 🏴‍☠️ PiratShop︲/setup – role (obsługa, Klient, rangi za wydatki), kategorie i kanały w stylu marki, uprawnienia,
// panele na swoje kanały i nick bota. Wszystko zapisuje się w MongoDB (kolekcja guilds).
// Drugi raz nic nie dubluje: znajduje swoje role i kanały (po ID z bazy albo po nazwie) i tylko poprawia uprawnienia.
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const state = require('./state.js');
const { channelName, categoryName } = require('./style/symbols.js');
const registry = require('./panels/registry.js');

const P = PermissionFlagsBits;
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];

// obsługa + Klient z configu, a pod nimi rangi za wydatki (od najwyższej)
const wszystkieRole = () => [...config.setup.roles, ...[...(config.ranks || [])].sort((a, b) => b.min - a.min).map((r) => ({ key: r.key, name: r.name, color: r.color, hoist: true }))];

async function rola(guild, def, roles, wynik) {
  const ist = (roles[def.key] && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === def.name);
  if (ist) {
    roles[def.key] = ist.id;
    return ist;
  }
  const r = await guild.roles.create({ name: def.name, colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: false, reason: `${config.name} – /setup` });
  roles[def.key] = r.id;
  wynik.role += 1;
  return r;
}

// uprawnienia wg typu: public = wszyscy czytają (bez pisania) • staff = obsługa • admin = tylko administracja
function uprawnienia(guild, typ, role, botId) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.ManageChannels, P.ManageMessages] };
  const admin = role.admin ? [{ id: role.admin, allow: [...WIDZI, ...PISZE, P.ManageMessages] }] : [];
  const seller = role.seller ? [{ id: role.seller, allow: [...WIDZI, ...PISZE] }] : [];
  if (typ === 'public-cat') return [bot];
  if (typ === 'private') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, bot];
  if (typ === 'staff') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, bot];
  if (typ === 'admin') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, bot];
  return [{ id: everyone, allow: WIDZI, deny: [P.SendMessages, P.AddReactions, P.CreatePublicThreads, P.CreatePrivateThreads] }, ...admin, bot];
}

async function kanal(guild, { key, nazwa, typ, parent, rodzaj = ChannelType.GuildText }, mapa, wynik, role) {
  const perms = uprawnienia(guild, typ, role, guild.client.user.id);
  let ch = mapa[key] && (await guild.channels.fetch(mapa[key]).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && c.name === nazwa && (rodzaj !== ChannelType.GuildText || c.parentId === (parent || null)));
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
  const s = await state.wczytaj(guild.id); // świeże dane z bazy (np. po ręcznej zmianie)
  const roles = { ...s.roles };
  const categories = { ...s.categories };
  const channels = { ...s.channels };
  const wynik = { role: 0, kanaly: 0, panele: 0 };

  for (const def of wszystkieRole()) await rola(guild, def, roles, wynik);
  await state.zapiszMapy(guild.id, { roles }); // zapis po rolach – jak coś padnie dalej, drugi /setup ich nie zdubluje

  const role = { admin: roles.admin, seller: roles.seller };
  for (const kat of config.setup.categories) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.name), typ: kat.private ? 'private' : 'public-cat', rodzaj: ChannelType.GuildCategory }, categories, wynik, role);
    for (const c of kat.channels) await kanal(guild, { key: c.key, nazwa: channelName(c.emoji, c.name), typ: c.type, parent: k.id }, channels, wynik, role);
  }
  await state.zapiszMapy(guild.id, { categories, channels });

  if (config.botNick && guild.members.me && guild.members.me.nickname !== config.botNick) await guild.members.me.setNickname(config.botNick).catch(() => {});

  if (panele)
    for (const [klucz, kanalKlucz] of Object.entries(config.setup.panels || {})) {
      const ch = channels[kanalKlucz] && (await guild.channels.fetch(channels[kanalKlucz]).catch(() => null));
      if (!ch || !registry.builders[klucz]) continue;
      const msg = await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      if (msg) wynik.panele += 1;
    }
  return wynik;
}

module.exports = { setup, uprawnienia, wszystkieRole };
