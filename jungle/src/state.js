// 🐒 JungleExchange︲ustawienia serwera (role, kanały, panele, opcje z Panelu Ownera) – źródło prawdy to MongoDB (kolekcja guilds),
// a w pamięci trzymamy tylko kopię do szybkiego odczytu. Każdy zapis idzie NAJPIERW do bazy, potem do kopii.
const { Guild } = require('./db/models');

const GDZIE = ['roles', 'categories', 'channels', 'panels', 'settings'];
const pusty = () => ({ roles: {}, categories: {}, channels: {}, panels: {}, settings: {} });
const cache = new Map(); // guildId → { roles, categories, channels, panels, settings }

// .lean() oddaje pola Map jako zwykłe obiekty – kopiujemy, żeby nikt nie zmienił cache przez przypadek
const zDokumentu = (doc) => {
  const s = pusty();
  for (const g of GDZIE) Object.assign(s[g], doc?.[g] || {});
  return s;
};

async function wczytaj(guildId) {
  const doc = await Guild.findOne({ guildId }).lean();
  const s = zDokumentu(doc);
  cache.set(guildId, s);
  return s;
}
async function wczytajWszystkie() {
  const docs = await Guild.find({}).lean();
  for (const d of docs) cache.set(d.guildId, zDokumentu(d));
  return docs.length;
}

const get = (guildId) => cache.get(guildId) || pusty();
const guildIds = () => [...cache.keys()];

// ustaw jedną wartość, np. ustaw(gid, 'panels', 'client', { channelId, messageId })
async function ustaw(guildId, gdzie, klucz, wartosc) {
  if (!GDZIE.includes(gdzie)) throw new Error(`Nieznane pole ustawień: ${gdzie}`);
  await Guild.updateOne({ guildId }, { $set: { [`${gdzie}.${klucz}`]: wartosc } }, { upsert: true, runValidators: true });
  const s = cache.get(guildId) || pusty();
  s[gdzie][klucz] = wartosc;
  cache.set(guildId, s);
}

// usuń wpis (np. panel, którego kanał ktoś skasował)
async function usun(guildId, gdzie, klucz) {
  await Guild.updateOne({ guildId }, { $unset: { [`${gdzie}.${klucz}`]: '' } });
  delete get(guildId)[gdzie]?.[klucz];
}

// zapis kilku map naraz (np. po /setup) – jedno zapytanie do bazy
async function zapiszMapy(guildId, mapy) {
  const set = {};
  for (const [gdzie, obj] of Object.entries(mapy)) for (const [k, v] of Object.entries(obj || {})) set[`${gdzie}.${k}`] = v;
  if (!Object.keys(set).length) return;
  await Guild.updateOne({ guildId }, { $set: set }, { upsert: true, runValidators: true });
  const s = cache.get(guildId) || pusty();
  for (const [gdzie, obj] of Object.entries(mapy)) Object.assign(s[gdzie], obj);
  cache.set(guildId, s);
}

const wyczysc = () => cache.clear(); // testy

module.exports = { wczytaj, wczytajWszystkie, get, guildIds, ustaw, usun, zapiszMapy, wyczysc };
