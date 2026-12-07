// ⚡ VoltCode ▸ /setup – role, kategorie i kanały + uprawnienia (weryfikacja chowa serwer) + wysyłka wszystkich paneli.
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

// wszystkie role: z configu + rangi klientów + role stanowisk z rekrutacji
const wszystkieRole = () => [
  ...config.setup.roles,
  ...config.ranks.map((r) => ({ key: r.key, name: r.name, color: r.color || config.color, hoist: true })),
  ...config.recruitment.positions.map((p) => ({ key: `pos_${p.id}`, name: p.role || p.name, color: config.color, hoist: false })),
];
// kategorie: z configu + osobna kategoria na każdy typ ticketów („Tickety Zakup”, „Tickety Pomoc”)
const wszystkieKategorie = () => {
  const { kluczKategorii } = require('./panels/tickets.js');
  const typy = [];
  for (const c of config.tickets.categories) {
    const key = kluczKategorii(c);
    if (!typy.some((x) => x.key === key)) typy.push({ key, name: c.kategoria || 'Tickety', private: true, channels: [] });
  }
  const zwykle = config.setup.categories.filter((k) => !k.private);
  const prywatne = config.setup.categories.filter((k) => k.private);
  return [...zwykle, ...typy, ...prywatne];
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
  const ukryj = S.verify('enabled') && role.member; // weryfikacja: bez roli „Zweryfikowany” widać tylko #weryfikacja
  if (typ === 'public-cat') return [bot];
  if (typ === 'private') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, bot];
  if (typ === 'staff') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, ...seller, bot];
  if (typ === 'admin') return [{ id: everyone, deny: [P.ViewChannel] }, ...admin, bot];
  if (typ === 'verify') return [{ id: everyone, allow: WIDZI, deny: [P.SendMessages, P.AddReactions] }, ...(role.member ? [{ id: role.member, deny: [P.ViewChannel] }] : []), ...admin, bot];
  const pisze = typ === 'write';
  if (ukryj)
    return [
      { id: everyone, deny: [P.ViewChannel] },
      { id: role.member, allow: pisze ? [...WIDZI, P.SendMessages] : WIDZI, deny: pisze ? [P.AddReactions] : [P.SendMessages, P.AddReactions] },
      ...admin,
      ...seller,
      bot,
    ];
  return [{ id: everyone, allow: pisze ? [...WIDZI, P.SendMessages] : WIDZI, deny: pisze ? [P.AddReactions] : [P.SendMessages, P.AddReactions] }, ...admin, ...seller, bot];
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
  const role = { admin: zapis.roles.admin, seller: zapis.roles.seller, member: zapis.roles.member };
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
  // panele na swoje kanały
  if (panele) {
    const lista = [
      ['verify', 'verify'],
      ['products', 'products'],
      ['tickets', 'tickets'],
      ['client', 'client'],
      ['reviews', 'reviews'],
      ['legit', 'legit'],
      ['recruitment', 'recruitment'],
      ['admin', 'admin'],
    ];
    for (const [klucz, kanalKey] of lista) {
      const ch = await guild.channels.fetch(zapis.channels[kanalKey]).catch(() => null);
      if (!ch) continue;
      await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      wynik.panele += 1;
    }
  }
  return wynik;
}

module.exports = { setup, uprawnienia };
