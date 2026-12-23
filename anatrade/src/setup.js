// 💧 Anatrade™︲/setup – role, kategorie i kanały w stylu marki, uprawnienia, cenniki, kategorie ticketów, liczniki i panele.
// Wszystko ląduje w MongoDB (kolekcja guilds). Drugi /setup niczego nie dubluje: znajduje swoje rzeczy po ID z bazy
// albo po nazwie i tylko poprawia uprawnienia, rodzica, nazwę i kolejność. Cudzych ról i kanałów nie rusza.
// AKTUALIZACJA: po wgraniu nowej wersji bot przy starcie robi to sam (auto) – dokłada nowe kanały i role, zmienia dawne nazwy i przemalowuje panele.
// Niczego przy tym nie wskrzesza: kanał albo rola, którą ktoś usunął, zostaje usunięta (wraca dopiero po ręcznym /setup).
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const state = require('./state.js');
const { SYM, channelName, categoryName, roleName } = require('./style/symbols.js');
const registry = require('./panels/registry.js');
const ui = require('./style/ui.js');
const { log } = require('./logs.js');

const P = PermissionFlagsBits;
const POWOD = `${config.name} – /setup`;
const WERSJA = 3; // podnieś, gdy zmienia się wygląd paneli albo dochodzą kanały i role – bot przy starcie sam zaktualizuje serwer
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions, P.UseExternalEmojis];
const WATKI = [P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads];
const BEZ_PISANIA = [P.SendMessages, P.AddReactions, ...WATKI];
const MOWI = [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.UseVAD];
// @everyone / @here na nowych serwerach może wołać każdy – tu pinguje tylko administracja i bot
const BEZ_PINGU = [P.MentionEveryone];
// kto jest w której grupie (klucze z config.roles)
const KLIENCI = ['client', 'regular', 'vip', 'legend'];
const OBSLUGA = ['mod', 'support'];
const ZESPOL = ['mod', 'support', 'trial', 'seller'];

// ───────────── ROLE ─────────────
// zespół dostaje nieszkodliwy znacznik („Priorytetowy rozmówca”) – dzięki niemu komendy ekipy widzi tylko ekipa; mod = komendy moderacji.
// Bot nie może dać uprawnienia, którego sam nie ma, więc wtedy je pomija.
const prawaRoli = (guild, def) => [def.team ? P.PrioritySpeaker : null, def.mod ? P.ModerateMembers : null].filter((x) => x && guild.members.me?.permissions?.has?.(x) !== false);

async function rola(guild, def, roles, wynik, auto) {
  const nazwa = roleName(def.name);
  const prawa = prawaRoli(guild, def);
  const ist = (roles[def.key] && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === nazwa || r.name === def.name);
  if (!ist && auto && roles[def.key]) return null; // ktoś ją usunął
  if (ist) {
    roles[def.key] = ist.id;
    if (ist.editable) {
      if (ist.name !== nazwa) await ist.setName(nazwa, POWOD).catch(() => {});
      if (prawa.length && !ist.permissions.has(prawa)) await ist.setPermissions(ist.permissions.add(...prawa), POWOD).catch((e) => console.error(`⚠️ Uprawnienia roli ${def.name}:`, e.message));
    }
    return ist;
  }
  // mentionable: false – inaczej klient mógłby na swoim kanale pingować całe rangi (bot i administracja i tak mogą)
  const r = await guild.roles.create({ name: nazwa, colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: false, permissions: prawa, reason: POWOD });
  roles[def.key] = r.id;
  wynik.role += 1;
  return r;
}

// kolejność z configu tylko w miejscach, które zajmują NASZE elementy – cudze role i kategorie stoją dokładnie tam, gdzie stały (null = nic do zmiany)
function poukladaj(lista, miejsce) {
  const kolejka = lista.filter((x) => miejsce.has(x.id)).sort((a, b) => miejsce.get(a.id) - miejsce.get(b.id));
  let n = 0;
  const nowa = lista.map((x) => (miejsce.has(x.id) ? kolejka[n++] : x));
  return nowa.some((x, i) => x !== lista[i]) ? nowa : null;
}
// Zapas, gdy Discord nie pozwala wysłać całej listy (są w niej role nad botem): same nasze role na jak najmniejszej liczbie pozycji.
// Role na tej samej pozycji Discord układa po ID – starsza stoi wyżej – więc nowa pozycja jest potrzebna tylko tam, gdzie wyżej ma stać młodsza.
function samoNasze(nasze, limit) {
  let position = 1;
  const wynik = [];
  for (let n = nasze.length - 1; n >= 0; n -= 1) {
    if (nasze[n + 1] && BigInt(nasze[n].id) > BigInt(nasze[n + 1].id)) position += 1;
    wynik.push({ role: nasze[n].id, position });
  }
  return position < limit ? wynik : null; // null = nad naszymi rolami nie ma już miejsca pod rolą bota
}
// nowe role Discord dokłada na sam dół, więc bez tego „Moderator” byłby pod „Klientem”
async function ulozRole(guild, roles) {
  const moja = guild.members.me?.roles?.highest;
  const lista = [...guild.roles.cache.values()].sort((a, b) => a.position - b.position); // od @everyone w górę
  const doRuszenia = new Set(lista.filter((r) => r.position < (moja?.position ?? 0)).map((r) => r.id)); // wyżej niż bot – nie ruszy
  const nowa = poukladaj(lista, new Map(config.roles.map((d, n) => [roles[d.key], -n]).filter(([id]) => doRuszenia.has(id))));
  if (!nowa) return true;
  const wyslij = (pozycje) => guild.roles.setPositions(pozycje).then(() => null, (e) => e);
  let blad = await wyslij(nowa.map((r, position) => ({ role: r.id, position })));
  const zapas = blad && samoNasze(config.roles.map((d) => guild.roles.cache.get(roles[d.key])).filter((r) => r && doRuszenia.has(r.id)), moja.rawPosition);
  if (zapas) blad = await wyslij(zapas);
  if (blad) console.error(`⚠️ Kolejność ról: ${blad.message} – przeciągnij rolę bota na samą górę listy ról i odpal /setup jeszcze raz.`);
  return !blad;
}

// ───────────── UPRAWNIENIA ─────────────
function uprawnienia(guild, typ, role, botId, extra = []) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.Connect, P.MentionEveryone, P.ManageChannels, P.ManageMessages, P.ManageRoles] };
  const dla = (klucze, allow, deny = []) => klucze.filter((k) => role[k]).map((k) => ({ id: role[k], allow, ...(deny.length ? { deny } : {}) }));
  const admin = dla(['admin', 'coowner'], [...WIDZI, ...PISZE, P.ManageMessages]);
  const owner = dla(['owner'], [...WIDZI, ...PISZE]);
  const zarzad = [...admin, ...owner];
  const ukryty = { id: everyone, deny: [P.ViewChannel] };
  const czyta = (klucze) => dla(klucze, WIDZI, BEZ_PISANIA);
  const pisze = (klucze) => dla(klucze, [...WIDZI, ...PISZE], [...BEZ_PINGU, ...WATKI]);
  const mowi = (klucze) => [ukryty, ...dla(klucze, MOWI), ...dla(['admin', 'coowner', 'owner'], [...MOWI, P.MuteMembers, P.MoveMembers]), bot];
  switch (typ) {
    case 'public': // zweryfikowani czytają
      return [ukryty, ...czyta(['member']), ...zarzad, bot];
    case 'write': // zweryfikowani piszą
      return [ukryty, ...pisze(['member']), ...zarzad, bot];
    case 'client': // piszą klienci i zespół, reszta czyta (kanał pokazuje sama ranga Członek, więc klient z blacklisty też go traci)
      return [ukryty, ...czyta(['member']), ...dla(KLIENCI, PISZE, [...BEZ_PINGU, ...WATKI]), ...pisze(ZESPOL), ...zarzad, bot];
    case 'seller': // sprzedawcy czytają
      return [ukryty, ...czyta(['seller']), ...zarzad, bot];
    case 'sellerWrite':
      return [ukryty, ...pisze(['seller']), ...zarzad, bot];
    case 'team': // cały zespół czyta
      return [ukryty, ...czyta(ZESPOL), ...zarzad, bot];
    case 'teamWrite':
      return [ukryty, ...pisze(ZESPOL), ...zarzad, bot];
    case 'staff': // moderatorzy i support czytają
      return [ukryty, ...czyta(OBSLUGA), ...zarzad, bot];
    case 'staffWrite':
      return [ukryty, ...pisze(OBSLUGA), ...zarzad, bot];
    case 'mod': // logi dla moderacji
      return [ukryty, ...czyta(['mod', 'admin', 'coowner']), ...owner, bot];
    case 'admin': // administracja czyta (logi, transkrypty) – pisze tylko bot
      return [ukryty, ...czyta(['admin', 'coowner']), ...owner, bot];
    case 'owner': // tylko właściciele
      return [ukryty, ...dla(['coowner'], WIDZI, BEZ_PISANIA), ...owner, bot];
    case 'voice':
      return mowi(['member']);
    case 'teamVoice':
      return mowi(ZESPOL);
    case 'staffVoice':
      return mowi(OBSLUGA);
    case 'ticket': // kategoria ticketów – widzą wybrane role (+ autor, dodawany przy tworzeniu)
      return [ukryty, ...dla(extra.filter((k) => k !== 'admin'), [...WIDZI, ...PISZE], BEZ_PINGU), ...zarzad, bot];
    default: // start: widzą wszyscy, nikt nie pisze
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...zarzad, bot];
  }
}

// ───────────── KANAŁY ─────────────
// stare = nazwy, pod którymi kanał też jest „nasz” • dawne = nazwy z poprzedniej wersji (taki kanał dostaje nową nazwę i nowe uprawnienia)
const bezLicznika = (n) => String(n).split(SYM.link)[0];
async function kanal(guild, { key, nazwa, stare = [], dawne = [], typ, parent, rodzaj = ChannelType.GuildText, extra }, mapa, wynik, role, auto) {
  const perms = uprawnienia(guild, typ, role, guild.client.user.id, extra);
  let ch = mapa[key] && (await guild.channels.fetch(mapa[key]).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && ([nazwa, ...stare].includes(c.name) || dawne.includes(bezLicznika(c.name))) && (rodzaj === ChannelType.GuildCategory || c.parentId === (parent || null)));
  if (!ch && auto && (mapa[key] || (!parent && rodzaj !== ChannelType.GuildCategory))) return null; // ktoś go usunął (albo całą jego kategorię)
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: perms, reason: POWOD });
    if (rodzaj !== ChannelType.GuildCategory) wynik.kanaly += 1; // kategorii nie liczymy jako kanałów
  } else {
    const dawna = dawne.includes(bezLicznika(ch.name));
    if (dawna) await ch.setName(nazwa, POWOD).catch((e) => console.error(`⚠️ Nazwa ${key}:`, e.message));
    // sama aktualizacja nie rusza miejsca ani uprawnień kanałów, które ktoś ustawił po swojemu
    if (!auto && parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    if (!auto || dawna) await ch.permissionOverwrites.set(perms, POWOD).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  }
  mapa[key] = ch.id;
  return ch;
}

// nasze kategorie w kolejności z configu (tickety na końcu)
async function ulozKategorie(guild, categories) {
  const lista = [...guild.channels.cache.filter((c) => c.type === ChannelType.GuildCategory).values()].sort((a, b) => a.position - b.position);
  const nowa = poukladaj(lista, new Map([...config.categories, ...config.ticketCategories].map((k, n) => [categories[k.key], n])));
  if (nowa) await guild.channels.setPositions(nowa.map((c, position) => ({ channel: c.id, position }))).catch((e) => console.error('⚠️ Kolejność kategorii:', e.message));
}

// w trakcie /setup bot robi dziesiątki kanałów i ról – logi serwera (serverlogs.js) wtedy milczą (zdarzenia Discorda dochodzą z opóźnieniem)
const trwa = new Map(); // guildId → do kiedy
const wTrakcie = (guildId) => (trwa.get(guildId) || 0) > Date.now();
async function setup(guild, opcje) {
  trwa.set(guild.id, Infinity);
  try {
    return await wykonaj(guild, opcje);
  } finally {
    trwa.set(guild.id, Date.now() + 15000);
  }
}
async function wykonaj(guild, { panele = true, auto = false } = {}) {
  const s = await state.wczytaj(guild.id); // świeże dane z bazy
  const roles = { ...s.roles };
  const categories = { ...s.categories };
  const channels = { ...s.channels };
  const wynik = { role: 0, kanaly: 0, panele: 0 };

  for (const def of config.roles) await rola(guild, def, roles, wynik, auto);
  await state.zapiszMapy(guild.id, { roles }); // zapis po rolach – jak coś padnie dalej, drugi /setup ich nie zdubluje
  wynik.kolejnosc = await ulozRole(guild, roles); // false = Discord odmówił, bo rola bota stoi za nisko

  const liczniki = require('./services/liczniki.js');
  for (const kat of config.categories) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.name), typ: kat.type, rodzaj: ChannelType.GuildCategory }, categories, wynik, roles, auto);
    for (const c of kat.channels) {
      const nazwa = c.counter ? await liczniki.nazwa(guild.id, c) : channelName(c.emoji, c.name);
      const dawne = (c.was || []).map((n) => channelName(n.slice(0, n.indexOf(' ')), n.slice(n.indexOf(' ') + 1))); // „🎁 drop” → „🎁︲drop”
      const ch = await kanal(guild, { key: c.key, nazwa, stare: [channelName(c.emoji, c.name)], dawne, typ: c.type, parent: k?.id, rodzaj: c.voice ? ChannelType.GuildVoice : ChannelType.GuildText }, channels, wynik, roles, auto);
      if (ch && c.counter && ch.name !== nazwa) await ch.setName(nazwa).catch(() => {});
    }
  }
  for (const tk of config.ticketCategories)
    await kanal(guild, { key: tk.key, nazwa: categoryName(tk.name), typ: 'ticket', rodzaj: ChannelType.GuildCategory, extra: tk.roles || ['admin'] }, categories, wynik, roles, auto);
  await state.zapiszMapy(guild.id, { categories, channels });
  await ulozKategorie(guild, categories);

  const cennik = require('./modules/cennik.js');
  if (!auto) wynik.kanaly += await cennik.zapewnij(guild); // cenniki startowe z config.js (tylko za pierwszym razem) i kanał na każdy z nich

  if (config.botNick && guild.members.me && guild.members.me.nickname !== config.botNick) await guild.members.me.setNickname(config.botNick).catch(() => {});

  if (panele) {
    await registry.sprzatnij(guild);
    wynik.panele += await cennik.wyslijPanele(guild);
    for (const [klucz, kanalKlucz] of Object.entries(config.panels || {})) {
      const ch = channels[kanalKlucz] && (await guild.channels.fetch(channels[kanalKlucz]).catch(() => null));
      if (!ch || !registry.builder(klucz)) continue;
      const msg = await registry.sendPanel(ch, klucz).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      if (msg) wynik.panele += 1;
    }
    await state.ustaw(guild.id, 'settings', 'look', WERSJA);
    await registry.zapamietajBanery(guild.id);
  }
  await require('./services/logo.js').ustaw(guild);
  return wynik;
}

// start bota po wgraniu nowej wersji: serwer z poprzednim wyglądem aktualizuje się sam (→ true = zrobione)
async function aktualizuj(guild) {
  const s = state.get(guild.id);
  if (!Object.keys(s.channels).length || s.settings.look === WERSJA) return false;
  console.log(`🔄 Nowa wersja bota – aktualizuję serwer ${guild.name}...`);
  const w = await setup(guild, { auto: true });
  console.log(`✅ Serwer zaktualizowany: nowe role ${w.role}, nowe kanały ${w.kanaly}, panele ${w.panele}`);
  await log(guild, 'serwer', 'Aktualizacja Bota', [
    ui.row('Nowe Kanały', ui.code(w.kanaly), ui.e('hashtag')),
    ui.row('Nowe Role', ui.code(w.role), ui.e('korona')),
    ui.row('Odświeżone Panele', ui.code(w.panele), ui.e('odswiez')),
    w.kolejnosc ? null : ui.row('Do Zrobienia', 'przeciągnij rolę bota __na samą górę__ i wpisz `/setup`', ui.e('uwaga')),
  ]);
  return true;
}

module.exports = { setup, aktualizuj, wTrakcie, uprawnienia, WERSJA };
