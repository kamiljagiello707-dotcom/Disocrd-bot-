// 💎 FalityShop︲/setup – role (obsługa, rangi za wydatki, nagrody za zaproszenia, role z „Zaznacz role”), kategorie i kanały
// w stylu marki + uprawnienia (weryfikacja chowa serwer) + wysyłka wszystkich paneli + reakcje pod „Zaznacz role” + nick bota.
// Drugi raz nic nie dubluje, a uprawnienia kanałów ustawia od nowa (np. po włączeniu weryfikacji).
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const db = require('./db.js');
const S = require('./settings.js');
const { channelName, categoryName } = require('./style/symbols.js');
const counters = require('./counters.js');
const registry = require('./panels/registry.js');

const P = PermissionFlagsBits;
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];

// wszystkie role: obsługa i klienci z configu + rangi za wydatki + nagrody za zaproszenia + role z „Zaznacz role” (do pingów)
const wszystkieRole = () => [
  ...config.setup.roles,
  ...(config.ranks || []).map((r) => ({ key: r.key, name: r.name, color: r.color, hoist: true })),
  ...(config.invites?.rewards || []).map((r) => ({ key: `invite${r.count}`, name: r.role, color: r.color, hoist: false })),
  ...(config.reactionRoles || []).map((r) => ({ key: r.key, name: r.name, color: 0xfecdd3, hoist: false, mentionable: true })),
];
// kategorie: z configu + osobna kategoria na każdy typ ticketów („Tickety Zakup”, „Tickety Pomoc”)
const wszystkieKategorie = () => {
  const { kluczKategorii } = require('./panels/tickets.js');
  const typy = [];
  for (const c of config.tickets.categories) {
    const key = kluczKategorii(c);
    if (!typy.some((x) => x.key === key)) typy.push({ key, name: c.kategoria || 'Tickety', private: true, channels: [] });
  }
  // tickety przed kategorią administracji (prywatna kategoria z configu zawsze na końcu)
  const publiczne = config.setup.categories.filter((k) => !k.private);
  const prywatne = config.setup.categories.filter((k) => k.private);
  return [...publiczne, ...typy, ...prywatne];
};

async function rola(guild, def, zapis, wynik) {
  const ist = (zapis.roles[def.key] && (await guild.roles.fetch(zapis.roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === def.name);
  if (ist) {
    zapis.roles[def.key] = ist.id;
    return { r: ist, nowa: false };
  }
  const r = await guild.roles.create({ name: def.name, color: def.color, hoist: Boolean(def.hoist), mentionable: Boolean(def.mentionable), reason: `${config.name} – /setup` });
  zapis.roles[def.key] = r.id;
  wynik.role += 1;
  return { r, nowa: true };
}

// uprawnienia wg typu kanału
function uprawnienia(guild, typ, role, botId) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.ManageChannels, P.ManageMessages] };
  const admin = role.admin ? [{ id: role.admin, allow: [...WIDZI, ...PISZE, P.ManageMessages] }] : [];
  const seller = role.seller ? [{ id: role.seller, allow: [...WIDZI, ...PISZE, P.ManageMessages] }] : [];
  const partner = role.partner ? [{ id: role.partner, allow: [...WIDZI, ...PISZE] }] : [];
  const ukryj = S.verify('enabled') && role.member; // weryfikacja: bez roli „Zweryfikowany” widać tylko #weryfikacja
  if (typ === 'public-cat') return [bot];
  if (typ === 'private') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, bot];
  if (typ === 'staff') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, ...partner, bot];
  if (typ === 'admin') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, bot];
  if (typ === 'verify') return [{ id: everyone, allow: WIDZI, deny: [P.SendMessages, P.AddReactions] }, ...(role.member ? [{ id: role.member, deny: [P.ViewChannel] }] : []), ...admin, bot];
  // write = wszyscy piszą (bez reakcji) • react = czytają i klikają reakcje • partner = czytają, piszą realizatorzy • public = tylko czytają
  const pisze = typ === 'write';
  const reaguje = typ === 'react';
  const allow = pisze ? [...WIDZI, P.SendMessages] : reaguje ? [...WIDZI, P.AddReactions] : WIDZI;
  const deny = pisze ? [P.AddReactions] : reaguje ? [P.SendMessages] : [P.SendMessages, P.AddReactions];
  const extra = typ === 'partner' ? partner : [];
  if (ukryj) return [{ id: everyone, deny: [P.ViewChannel] }, { id: role.member, allow, deny }, ...admin, ...seller, ...extra, bot];
  return [{ id: everyone, allow, deny }, ...admin, ...seller, ...extra, bot];
}

async function kanal(guild, { key, nazwa, typ, parent, rodzaj = ChannelType.GuildText }, zapis, gdzie, wynik, role) {
  const id = zapis[gdzie][key];
  const perms = uprawnienia(guild, typ, role, guild.client.user.id);
  let ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && c.name === (rodzaj === ChannelType.GuildText ? nazwa.toLowerCase() : nazwa) && (rodzaj !== ChannelType.GuildText || c.parentId === (parent || null)));
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: perms, reason: `${config.name} – /setup` });
    wynik.kanaly += 1;
  } else {
    if (parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    await ch.permissionOverwrites.set(perms, `${config.name} – /setup`).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  }
  zapis[gdzie][key] = ch.id;
  return ch;
}

async function setup(guild, { panele = true } = {}) {
  const zapis = db.load('setup');
  zapis.roles ||= {};
  zapis.channels ||= {};
  zapis.categories ||= {};
  const wynik = { role: 0, kanaly: 0, panele: 0, zweryfikowani: 0 };
  // role
  let nowaCzlonek = false;
  for (const def of wszystkieRole()) {
    const { nowa } = await rola(guild, def, zapis, wynik);
    if (def.key === 'member' && nowa) nowaCzlonek = true;
  }
  db.save('setup');
  const role = { admin: zapis.roles.admin, seller: zapis.roles.seller, partner: zapis.roles.partner, member: zapis.roles.member };
  // pierwsza weryfikacja: obecni gracze dostają „Zweryfikowany” od razu (nikt nie traci dostępu do serwera)
  if (nowaCzlonek && role.member) {
    await guild.members.fetch().catch(() => {});
    for (const m of guild.members.cache.values()) {
      if (m.user.bot || m.roles.cache.has(role.member)) continue;
      if (await m.roles.add(role.member, `${config.name} – /setup`).catch(() => null)) wynik.zweryfikowani += 1;
    }
  }
  // kategorie i kanały
  for (const kat of wszystkieKategorie()) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.name), typ: kat.private ? 'private' : 'public-cat', rodzaj: ChannelType.GuildCategory }, zapis, 'categories', wynik, role);
    for (const c of kat.channels) {
      const nazwa = c.counter ? counters.nazwa(c.counter) : channelName(c.emoji, c.name);
      await kanal(guild, { key: c.key, nazwa, typ: c.type, parent: k.id }, zapis, 'channels', wynik, role);
    }
  }
  db.save('setup');
  // nick bota („FalıtyShop︲Bot”)
  if (config.botNick && guild.members.me?.nickname !== config.botNick) await guild.members.me?.setNickname(config.botNick).catch(() => {});
  // panele na swoje kanały (klucz panelu = klucz kanału)
  if (panele) {
    const lista = ['verify', 'rules', 'reactions', 'calc', 'tickets', 'client', 'legit', 'opinie', 'czylegit', 'daily', 'team', 'stats', 'invites', 'partners', 'admin', 'settle'];
    for (const klucz of lista) {
      const ch = zapis.channels[klucz] && (await guild.channels.fetch(zapis.channels[klucz]).catch(() => null));
      if (!ch || !registry.builders[klucz]) continue;
      const msg = await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      if (msg && klucz === 'reactions') await require('./panels/reactions.js').dodajReakcje(msg);
      if (msg && klucz === 'czylegit') await require('./panels/czylegit.js').dodajReakcje(msg);
      if (msg) wynik.panele += 1;
    }
    await require('./panels/blacklist.js').napraw(guild).catch(() => {});
  }
  return wynik;
}

module.exports = { setup, uprawnienia };
