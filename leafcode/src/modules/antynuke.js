// 🍂 LeafCode︲ANTY NUKE: ktoś (administrator, przejęte konto albo bot) masowo usuwa kanały i rangi, banuje, wyrzuca, robi kanały albo webhooki → bot od razu
// zabiera mu wszystkie rangi (kwarantanna), a po chwili sam sprząta: stawia usunięte kanały i rangi, zdejmuje bany, kasuje to, co tamten narobił (Auto Naprawa).
// Kto co zrobił, mówi dziennik zdarzeń Discorda. Limity: config.guard.limits. Po restarcie bot doczytuje, co się działo, gdy był wyłączony.
const { AuditLogEvent: A } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const kopia = require('../services/kopia.js');
const straz = require('../services/straz.js');
const ustawienia = require('../services/ustawienia.js');
const { oznacz } = require('../services/moderacja.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const G = config.guard;
const TX = config.texts.guard;
const MIN = 60 * 1000;
const CISZA = 4000; // tyle po ostatnim ruchu atakującego zaczyna się naprawa (część jego zapytań Discord przyjął przed zabraniem rang)
const IKONY = { kanalUsun: 'hashtag', kanalNowy: 'plus', kanalNazwa: 'olowek', rolaUsun: 'medal', rolaNowa: 'plus', rolaNazwa: 'olowek', ban: 'mlotek', kick: 'usun_osobe', przerwa: 'zegar', webhook: 'link', emotka: 'obraz', prawa: 'uwaga' };

// wpis z dziennika → { co, id, n, stara } (null = nie liczymy)
const zmiana = (wpis, klucz) => wpis.changes?.find((c) => c.key === klucz);
function rozpoznaj(wpis) {
  const id = wpis.targetId;
  switch (wpis.action) {
    case A.ChannelDelete: return { co: 'kanalUsun', id };
    case A.ChannelCreate: return { co: 'kanalNowy', id };
    case A.ChannelUpdate: return zmiana(wpis, 'name') ? { co: 'kanalNazwa', id, stara: zmiana(wpis, 'name').old } : null;
    case A.RoleDelete: return { co: 'rolaUsun', id };
    case A.RoleCreate: return { co: 'rolaNowa', id };
    case A.RoleUpdate: return zmiana(wpis, 'name') ? { co: 'rolaNazwa', id, stara: zmiana(wpis, 'name').old } : null;
    case A.MemberBanAdd: return { co: 'ban', id };
    case A.MemberKick: return { co: 'kick', id };
    case A.MemberPrune: return { co: 'kick', n: Number(wpis.extra?.removed) || 1 };
    case A.MemberUpdate: return zmiana(wpis, 'communication_disabled_until')?.new ? { co: 'przerwa', id } : null;
    case A.WebhookCreate: return { co: 'webhook', id };
    case A.EmojiDelete: case A.StickerDelete: return { co: 'emotka', id };
    default: return null;
  }
}

// ───────────── LICZENIE ─────────────
const ruchy = new Map(); // „serwer:osoba” → [{ co, id, n, stara, at }] z ostatniej godziny
const ataki = new Map(); // „serwer:osoba” → { timer, ruchy, at } – trwa sprzątanie po tej osobie
const klucz = (guildId, userId) => `${guildId}:${userId}`;
const suma = (lista) => lista.reduce((s, r) => s + (r.n || 1), 0);
// za dużo tego samego → ruchy, które bot ma cofnąć
function zaDuzo(lista, co, at) {
  const [wMinute, wGodzine] = G.limits[co] || [Infinity, Infinity];
  const te = lista.filter((r) => r.co === co);
  if (suma(te.filter((r) => at - r.at < MIN)) >= wMinute) return lista.filter((r) => at - r.at < 10 * MIN);
  return suma(te) >= wGodzine ? lista : null;
}
// straznik.js też tu liczy (próby zmiany uprawnień), a komendy – wyrzucone osoby
async function licz(guild, userId, ruch, at = Date.now()) {
  if (straz.pomijany(guild, userId) || !ustawienia.ochrona(guild.id).nuke) return;
  const k = klucz(guild.id, userId);
  const r = { ...ruch, at };
  const atak = ataki.get(k);
  if (atak) {
    atak.ruchy.push(r);
    return zaplanuj(guild, userId, atak);
  }
  const lista = [...(ruchy.get(k) || []), r].filter((x) => at - x.at < 60 * MIN);
  ruchy.set(k, lista);
  const winne = zaDuzo(lista, r.co, at);
  if (winne) await zatrzymaj(guild, userId, winne);
}

// ───────────── ZATRZYMANIE I NAPRAWA ─────────────
const wiersze = (lista) => Object.keys(TX.actions).map((co) => [co, suma(lista.filter((r) => r.co === co))]).filter(([, n]) => n).map(([co, n]) => ui.row(TX.actions[co], ui.code(n), e(IKONY[co])));
const osoba = (user, userId) => ui.row('Osoba', user ? kto(user) : `<@${userId}>`, e('osoba'));
async function zatrzymaj(guild, userId, winne) {
  const atak = { ruchy: [...winne], timer: null };
  ataki.set(klucz(guild.id, userId), atak);
  ruchy.delete(klucz(guild.id, userId));
  const r = await straz.zamknij(guild, userId, config.texts.ochrona.items.nuke.name);
  if (!r) return ataki.delete(klucz(guild.id, userId));
  atak.user = r.user;
  zaplanuj(guild, userId, atak);
  await kopia.zapamietaj(guild.id, { attackAt: Date.now() });
  const linie = [osoba(r.user, userId), ...wiersze(atak.ruchy), ui.row('Kara', ui.code(r.kara), e('klodka'))];
  atak.alarm = Boolean(await straz.alarm(guild, TX.nuke, linie, { user: r.user, rows: r.kara === 'Kwarantanna' ? straz.przyciski(userId) : [], pv: true }));
  atak.linie = linie;
}
function zaplanuj(guild, userId, atak) {
  if (atak.naprawia) return;
  clearTimeout(atak.timer);
  atak.timer = setTimeout(() => napraw(guild, userId, atak).catch((err) => console.error('⚠️ Auto naprawa:', err)), CISZA);
}
const usunJesli = async (co) => Boolean(co && (await co.delete(`${config.name} – ${TX.fixed}`).then(() => true, () => false)));
async function napraw(guild, userId, atak) {
  atak.naprawia = true;
  const k = klucz(guild.id, userId);
  try {
    if (!ustawienia.ochrona(guild.id).naprawa) return;
    const lista = atak.ruchy.splice(0);
    const id = (co) => [...new Set(lista.filter((r) => r.co === co).map((r) => r.id).filter(Boolean))];
    // restart w połowie → po starcie bot kończy z tego zapisu
    await state.ustaw(guild.id, 'settings', 'naprawa', { ...state.get(guild.id).settings.naprawa, [userId]: lista });
    const cofniete = { nowe: 0, bany: 0, nazwy: 0 };
    await kopia.poSetupie(guild, async () => {
      for (const x of id('kanalNowy')) cofniete.nowe += await usunJesli(guild.channels.cache.get(x));
      for (const x of id('rolaNowa')) cofniete.nowe += await usunJesli(guild.roles.cache.get(x));
    });
    const dane = [];
    for (const x of [...id('rolaUsun'), ...id('kanalUsun')]) dane.push(guild.channels.cache.has(x) || guild.roles.cache.has(x) ? null : await kopia.znajdz(guild.id, x));
    const w = await kopia.odtworz(guild, dane, TX.fixed);
    for (const x of id('ban')) {
      oznacz(x);
      cofniete.bany += await guild.bans.remove(x, TX.fixed).then(() => 1, () => 0);
    }
    // pierwsza zmiana nazwy pamięta tę prawdziwą
    const nazwy = new Map();
    for (const r of lista) if (['kanalNazwa', 'rolaNazwa'].includes(r.co) && r.stara && !nazwy.has(r.id)) nazwy.set(r.id, r.stara);
    for (const [x, stara] of nazwy) {
      const co = guild.channels.cache.get(x) || guild.roles.cache.get(x);
      if (co && co.name !== stara) cofniete.nazwy += await co.setName(stara, TX.fixed).then(() => 1, () => 0);
    }
    const reszta = { ...state.get(guild.id).settings.naprawa };
    delete reszta[userId];
    await state.ustaw(guild.id, 'settings', 'naprawa', reszta);
    await zapiszCzas(guild.id);
    const zrobione = [
      w.kanaly ? ui.row('Przywrócone kanały', ui.code(w.kanaly), e('hashtag')) : null,
      w.role ? ui.row('Przywrócone rangi', ui.code(w.role), e('medal')) : null,
      cofniete.bany ? ui.row('Zdjęte bany', ui.code(cofniete.bany), e('otwarta')) : null,
      cofniete.nazwy ? ui.row('Przywrócone nazwy', ui.code(cofniete.nazwy), e('olowek')) : null,
      cofniete.nowe ? ui.row('Usunięte zbędne kanały', ui.code(cofniete.nowe), e('kosz')) : null,
      w.bledy ? ui.row('Nie udało się', ui.code(w.bledy), e('uwaga')) : null,
    ].filter(Boolean);
    // kanał z logami też mógł zniknąć – wtedy alarm idzie dopiero teraz
    if (atak.alarm === false) await straz.alarm(guild, TX.nuke, atak.linie, { user: atak.user, rows: straz.przyciski(userId) });
    if (zrobione.length) await log(guild, 'ochrona', TX.fixed, zrobione, { color: ui.KOLORY.ok });
  } finally {
    atak.naprawia = false;
    if (atak.ruchy.length) zaplanuj(guild, userId, atak); // coś doszło w trakcie
    else setTimeout(() => ataki.get(k) === atak && !atak.ruchy.length && ataki.delete(k), MIN).unref?.();
  }
}

// ───────────── DZIENNIK ZDARZEŃ ─────────────
// do kiedy bot przeczytał dziennik (settings.auditAt) – po restarcie czyta dalej od tego miejsca
const czytane = new Map(); // guildId → ms
async function zapiszCzas(guildId) {
  const at = czytane.get(guildId);
  if (at && at !== state.get(guildId).settings.auditAt) await state.ustaw(guildId, 'settings', 'auditAt', at);
}
async function guildAuditLogEntryCreate(wpis, guild) {
  czytane.set(guild.id, Math.max(czytane.get(guild.id) || 0, wpis.createdTimestamp));
  const ruch = rozpoznaj(wpis);
  if (ruch) await licz(guild, wpis.executorId, ruch, wpis.createdTimestamp);
}
async function doczytaj(guild) {
  const od = Math.max(state.get(guild.id).settings.auditAt || Infinity, Date.now() - 24 * 60 * MIN);
  czytane.set(guild.id, Date.now());
  if (od === Infinity) return;
  const nowe = [];
  for (let before, n = 0; n < 10; n += 1) {
    // dziennik idzie od najnowszych, po 100 wpisów
    const strona = [...((await guild.fetchAuditLogs({ limit: 100, before }).catch((err) => console.error('⚠️ Dziennik zdarzeń (bot potrzebuje Administratora):', err.message)))?.entries.values() || [])];
    nowe.unshift(...strona.filter((w) => w.createdTimestamp > od).reverse());
    before = strona.at(-1)?.id;
    if (strona.length < 100 || strona.at(-1).createdTimestamp <= od) break;
  }
  for (const w of nowe) {
    await require('./straznik.js').events.guildAuditLogEntryCreate(w, guild).catch((err) => console.error('⚠️ Straż serwera:', err.message));
    const ruch = rozpoznaj(w);
    if (ruch) await licz(guild, w.executorId, ruch, w.createdTimestamp);
  }
}
async function onReady(client) {
  await straz.wczytaj();
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid);
    if (!guild) continue;
    // naprawa przerwana restartem
    for (const [userId, lista] of Object.entries(state.get(gid).settings.naprawa || {})) {
      const atak = { ruchy: lista, timer: null };
      ataki.set(klucz(gid, userId), atak);
      zaplanuj(guild, userId, atak);
    }
    await doczytaj(guild);
    if (guild.channels.cache.size) kopia.migawka(guild);
  }
}
async function tick(guild) {
  if (!czytane.has(guild.id)) czytane.set(guild.id, Date.now()); // pierwszy raz po /setup
  await zapiszCzas(guild.id);
  for (const [k, l] of ruchy) if (Date.now() - l.at(-1).at > 60 * MIN) ruchy.delete(k);
  await kopia.tick(guild);
}

module.exports = {
  name: 'anty nuke', tick, onReady, licz,
  // skasowany kanał albo ranga trafia do kosza razem z uprawnieniami i osobami (ten moduł jest pierwszy, więc zdąży przed resztą)
  events: { guildAuditLogEntryCreate, channelDelete: (ch) => ch.guild && kopia.wyrzucony(ch, 'channel'), roleDelete: (r) => kopia.wyrzucony(r, 'role') },
};
