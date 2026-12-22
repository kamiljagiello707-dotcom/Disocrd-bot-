// 💧 FastBuy™︲KTO TO JEST: rozpoznaje, co ktoś wpisał (ID, nick, telefon, konto, e-mail, link, portfel krypto), i szuka tej osoby
// w naszych danych: Scammers → Blacklist → ostatni werdykt → Verified Seller. Oszust bywa znany tylko z numeru albo linku, nie z Discorda.
const { ListEntry, SellerCheck } = require('../db/models');
const sellers = require('./sellers.js');

// typ → etykieta (angielska, widać ją na serwerze) i ikonka
const TYPY = {
  id: { label: 'Discord ID', emoji: 'id' },
  nick: { label: 'Username', emoji: 'user' },
  phone: { label: 'Phone Number', emoji: 'blik' },
  account: { label: 'Bank Account', emoji: 'bank' },
  email: { label: 'E-mail', emoji: 'chat' },
  link: { label: 'Profile Link', emoji: 'link' },
  wallet: { label: 'Crypto Wallet', emoji: 'crypto' },
};
const STRONY = /\b(?:vinted|olx|allegro|facebook|fb|instagram|tiktok|discord|steamcommunity|telegram|t|g2g|eldorado|x|twitter)\.(?:com|pl|gg|me|co|org)\b/i;
const PORTFEL = /^(?:(?:ltc1|bc1)[a-z0-9]{20,60}|[LM13][a-km-zA-HJ-NP-Z1-9]{25,34}|0x[a-fA-F0-9]{40}|T[a-km-zA-HJ-NP-Z1-9]{33})$/;

const normLink = (s) => String(s).toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');

// „<@123…>”, „123 456 789”, „@colaq”, „vinted.pl/member/1” → { type, value } (value zawsze w jednej, porównywalnej postaci)
function rozpoznaj(q) {
  const s = String(q ?? '').trim();
  const cyfry = s.replace(/\D/g, '');
  const bezSpacji = s.replace(/[\s-]+/g, '');
  if (/^<@!?\d{17,20}>$/.test(s) || /^\d{17,20}$/.test(s)) return { type: 'id', value: cyfry };
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) return { type: 'email', value: s.toLowerCase() };
  if (PORTFEL.test(s)) return { type: 'wallet', value: s.toLowerCase() };
  if (/^https?:\/\/\S+$/i.test(s) || /^(?:www\.)?[\w-]+(?:\.[\w-]+)+\/\S+$/i.test(s) || (STRONY.test(s) && !/\s/.test(s))) return { type: 'link', value: normLink(s) };
  if (/^(?:pl)?\d{26}$/i.test(bezSpacji)) return { type: 'account', value: cyfry };
  if (/^[a-z]{2}\d{2}[a-z0-9]{11,30}$/i.test(bezSpacji) && cyfry.length >= 10) return { type: 'account', value: bezSpacji.toLowerCase() };
  if (/^[\d\s+().-]+$/.test(s) && cyfry.length >= 9 && cyfry.length <= 15) return { type: 'phone', value: cyfry.slice(-9) };
  return { type: 'nick', value: s.toLowerCase().replace(/^@/, '') };
}
const klucz = (r) => `${r.type}:${r.value}`;

// dowolny tekst („BLIK 123 456 789, vinted.pl/member/1, @colaq”) → lista kluczy do bazy
function klucze(tekst) {
  const out = new Set();
  for (const kawalek of String(tekst ?? '').split(/[,;\n|]+/).map((x) => x.trim()).filter(Boolean)) {
    const r = rozpoznaj(kawalek);
    if (r.type !== 'nick') {
      out.add(klucz(r));
      continue;
    }
    // w środku zdania też może siedzieć numer, e-mail albo link
    const srodek = [...kawalek.matchAll(/[^\s@]+@[^\s@]+\.[a-z]{2,}|https?:\/\/\S+|(?:ltc1|bc1)[a-z0-9]{20,60}|\+?\d[\d\s-]{7,}\d/gi)].map((m) => rozpoznaj(m[0])).filter((x) => x.type !== 'nick');
    if (srodek.length) for (const x of srodek) out.add(klucz(x));
    else if (r.value && kawalek.split(/\s+/).length <= 2 && r.value.length <= 40) out.add(klucz(r));
  }
  return [...out].slice(0, 25);
}
// klucze konkretnej osoby: ID + nazwa użytkownika + to, co wpisano obok
const kluczeOsoby = ({ id, tag, tekst }) => [...new Set([...(id ? [`id:${id}`] : []), ...(tag ? [`nick:${String(tag).toLowerCase()}`] : []), ...klucze(tekst)])];

// wpisany tekst → osoba z Discorda (ID, wzmianka albo dokładna nazwa kogoś z serwera)
async function znajdzOsobe(guild, q) {
  const r = rozpoznaj(q);
  if (r.type === 'id') {
    const user = await guild.client.users.fetch(r.value).catch(() => null);
    return { r, id: r.value, user };
  }
  if (r.type !== 'nick' || !r.value) return { r, id: null, user: null };
  const pasuje = (m) => m.user.username.toLowerCase() === r.value;
  const zPamieci = guild.members.cache.find(pasuje);
  const zDiscorda = zPamieci || (await guild.members.fetch({ query: r.value, limit: 10 }).then((l) => l.find(pasuje)).catch(() => null));
  return { r, id: zDiscorda?.id || null, user: zDiscorda?.user || null };
}

// „@colaq, +48 123 456 789” → pierwszy kawałek, z którego da się rozpoznać osobę na Discordzie
async function znajdzWTekscie(guild, tekst) {
  for (const kawalek of String(tekst ?? '').split(/[,;\n|]+/).map((x) => x.trim()).filter(Boolean)) {
    const o = await znajdzOsobe(guild, kawalek);
    if (o.id) return o;
  }
  return { id: null, user: null };
}
// to, co wolno pokazać publicznie: numer, konto i e-mail tylko z końcówką (cały numer i tak znajdzie wyszukiwarka)
function publicznie(tekst) {
  const kawalki = String(tekst ?? '').split(/[,;\n|]+/).map((x) => x.trim()).filter(Boolean).map((k) => {
    const { type, value } = rozpoznaj(k);
    if (type === 'phone' || type === 'account') return `*** ${value.slice(-3)}`;
    if (type === 'email') return `${value[0]}***${value.slice(value.indexOf('@'))}`;
    return type === 'nick' ? k.replace(/\+?\d[\d\s-]{7,}\d/g, (n) => `*** ${n.replace(/\D/g, '').slice(-3)}`) : k;
  });
  return kawalki.join(', ').slice(0, 100);
}

const regex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pierwszy = (lista) => lista.find((x) => x.kind === 'scammer') || lista[0] || null;

// wszystko, co wiemy o osobie (ID + klucze) → { wpisy (listy), check (ostatni werdykt), seller (Verified Seller) }
async function dane(guildId, { id, keys = [], bezChecka = null }) {
  const lub = [...(keys.length ? [{ keys: { $in: keys } }] : [])];
  const wpisy = await ListEntry.find({ guildId, $or: [...lub, { userId: id || 'none' }] }).sort({ createdAt: -1 }).lean();
  const check = await SellerCheck.findOne({ guildId, verdict: { $ne: null }, ...(bezChecka ? { _id: { $ne: bezChecka } } : {}), $or: [...lub, { sellerId: id || 'none' }] }).sort({ decidedAt: -1 }).lean();
  return { wpisy, check, seller: id ? await sellers.aktywny(guildId, id) : null };
}

// wyszukiwarka: wpisany tekst → { r, id, user, entry, podobny, check, seller, przez }
//   podobny = tylko podobny nick (nie ta sama osoba na 100%) • przez = po czym znaleziono, np. „Phone Number”
async function szukaj(guild, q) {
  const { r, id, user } = await znajdzOsobe(guild, q);
  const keys = [...new Set([klucz(r), ...(id ? [`id:${id}`] : [])])];
  const { wpisy, check, seller } = await dane(guild.id, { id, keys });
  // ten sam nick, ale inne konto Discord → to może być ktoś inny
  const pewny = (w) => !id || !w.userId || w.userId === id || w.keys.some((k) => !k.startsWith('nick:') && keys.includes(k));
  const pewne = wpisy.filter(pewny);
  let entry = pierwszy(pewne);
  let podobny = false;
  if (!entry) {
    const nick = (user?.username || (r.type === 'nick' ? r.value : '')).toLowerCase();
    const zblizone = wpisy.length || nick.length < 4 ? wpisy : await ListEntry.find({ guildId: guild.id, keys: id ? `nick:${nick}` : new RegExp(`^nick:.*${regex(nick)}`) }).sort({ createdAt: -1 }).limit(5).lean();
    entry = pierwszy(zblizone);
    podobny = Boolean(entry);
  }
  return { r, id, user, entry, podobny, check, seller, przez: TYPY[r.type].label };
}

module.exports = { TYPY, rozpoznaj, klucze, kluczeOsoby, znajdzOsobe, znajdzWTekscie, publicznie, dane, szukaj };
