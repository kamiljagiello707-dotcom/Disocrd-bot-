// 💠 MixCode︲/setup – role, kategorie i kanały w stylu marki + wysyłka wszystkich paneli. Drugi raz nic nie dubluje.
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const db = require('./db.js');
const { channelName, categoryName } = require('./style/symbols.js');
const counters = require('./counters.js');
const registry = require('./panels/registry.js');

const P = PermissionFlagsBits;
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];

// panele: klucz panelu → klucz kanału
const PANELE = [
  ['rules', 'rules'],
  ['pricing', 'pricing'],
  ['tickets', 'tickets'],
  ['legit', 'legit'],
];

// kategorie: z configu + osobna (prywatna) kategoria na każdy typ ticketów („🛒︲Tickety Zakup”, „🎧︲Tickety Pomoc”)
const wszystkieKategorie = () => {
  const { kluczKategorii } = require('./panels/tickets.js');
  const typy = [];
  for (const c of config.tickets.categories) {
    const key = kluczKategorii(c);
    if (!typy.some((x) => x.key === key)) typy.push({ key, emoji: c.kategoriaEmoji || c.channelEmoji || '🎫', name: c.kategoria || 'Tickety', private: true, channels: [] });
  }
  const [pierwsza, ...reszta] = config.setup.categories;
  return [pierwsza, ...typy, ...reszta].filter(Boolean);
};

async function rola(guild, def, zapis, wynik) {
  const ist = (zapis.roles[def.key] && (await guild.roles.fetch(zapis.roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === def.name);
  if (ist) {
    zapis.roles[def.key] = ist.id;
    return ist;
  }
  const r = await guild.roles.create({ name: def.name, color: def.color, hoist: Boolean(def.hoist), mentionable: false, reason: `${config.name} – /setup` });
  zapis.roles[def.key] = r.id;
  wynik.role += 1;
  return r;
}

function uprawnienia(guild, typ, staffId, botId) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.ManageChannels, P.ManageMessages] };
  const staff = staffId ? [{ id: staffId, allow: [...WIDZI, ...PISZE, P.ManageMessages] }] : [];
  if (typ === 'public-cat') return [bot];
  if (typ === 'staff' || typ === 'private') return [{ id: everyone, deny: [P.ViewChannel] }, ...staff, bot];
  if (typ === 'write') return [{ id: everyone, allow: [...WIDZI, P.SendMessages], deny: [P.AddReactions] }, ...staff, bot];
  return [{ id: everyone, allow: WIDZI, deny: [P.SendMessages, P.AddReactions] }, ...staff, bot]; // public: czytają, nie piszą
}

async function kanal(guild, { key, nazwa, typ, parent, rodzaj = ChannelType.GuildText, przeniesPod }, zapis, gdzie, wynik, staffId) {
  const id = zapis[gdzie][key];
  let ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && c.name === (rodzaj === ChannelType.GuildText ? nazwa.toLowerCase() : nazwa) && (rodzaj !== ChannelType.GuildText || c.parentId === (parent || null)));
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: uprawnienia(guild, typ, staffId, guild.client.user.id), reason: `${config.name} – /setup` });
    wynik.kanaly += 1;
  } else if (przeniesPod && ch.parentId !== przeniesPod) await ch.setParent(przeniesPod, { lockPermissions: false }).catch(() => {});
  zapis[gdzie][key] = ch.id;
  return ch;
}

async function setup(guild, { panele = true } = {}) {
  const zapis = db.load('setup');
  zapis.roles ||= {};
  zapis.channels ||= {};
  zapis.categories ||= {};
  const wynik = { role: 0, kanaly: 0, panele: 0 };
  for (const def of config.setup.roles) await rola(guild, def, zapis, wynik);
  db.save('setup');
  const staffId = zapis.roles.staff;
  for (const kat of wszystkieKategorie()) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.emoji, kat.name), typ: kat.private ? 'private' : 'public-cat', rodzaj: ChannelType.GuildCategory }, zapis, 'categories', wynik, staffId);
    for (const c of kat.channels) {
      const nazwa = c.counter ? counters.nazwa(c.counter) : channelName(c.emoji, c.name);
      await kanal(guild, { key: c.key, nazwa, typ: c.type, parent: k.id, przeniesPod: k.id }, zapis, 'channels', wynik, staffId);
    }
  }
  db.save('setup');
  if (panele) {
    for (const [klucz, kanalKey] of PANELE) {
      const ch = await guild.channels.fetch(zapis.channels[kanalKey]).catch(() => null);
      if (!ch) continue;
      await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      wynik.panele += 1;
    }
  }
  return wynik;
}

module.exports = { setup, uprawnienia, PANELE };
