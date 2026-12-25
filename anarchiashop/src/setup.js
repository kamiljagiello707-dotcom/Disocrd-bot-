// ⚔️ AnarchiaShop︲/setup – role, kategorie i kanały w stylu marki, uprawnienia, cenniki, kategorie ticketów, liczniki i panele.
// Wszystko ląduje w MongoDB (kolekcja guilds). Drugi /setup niczego nie dubluje: znajduje swoje rzeczy po ID z bazy
// albo po nazwie i tylko poprawia uprawnienia, rodzica, nazwę i kolejność. Cudzych ról i kanałów nie rusza.
// AKTUALIZACJA: po wgraniu nowej wersji bot przy starcie robi to sam (auto) – dokłada nowe kanały i role i przemalowuje panele.
// Niczego przy tym nie wskrzesza: kanał albo rola, którą ktoś usunął, zostaje usunięta (wraca dopiero po ręcznym /setup).
const fs = require('fs');
const path = require('path');
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const state = require('./state.js');
const { SYM, channelName, categoryName, dawnaKategoria, roleName, serverName } = require('./style/symbols.js');
const registry = require('./panels/registry.js');
const ui = require('./style/ui.js');
const { log } = require('./logs.js');

const P = PermissionFlagsBits;
const POWOD = `${config.name} – /setup`;
const IKONA = path.join(__dirname, '..', 'assets', 'avatar.png');
const WERSJA = 5; // podnieś, gdy zmienia się wygląd paneli albo dochodzą kanały i role – bot przy starcie sam zaktualizuje serwer
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions, P.UseExternalEmojis];
const WATKI = [P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads];
const BEZ_PISANIA = [P.SendMessages, P.AddReactions, ...WATKI];
const MOWI = [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.UseVAD];
// @everyone / @here na nowych serwerach może wołać każdy – tu pinguje tylko administracja i bot
const BEZ_PINGU = [P.MentionEveryone];
// kto jest w której grupie (klucze z config.roles)
const ZESPOL = ['mod', 'support', 'helper', 'trial', 'seller', 'realizator'];

// ───────────── POPRZEDNI WYGLĄD SERWERA (do wersji 4) ─────────────
// Nowy układ dostaje tylko to, co wygląda tak, jak bot to kiedyś zostawił: kategoria ze starą nazwą, kanał w starej kategorii, rola w starym kolorze.
// Co ktoś przerobił na serwerze po swojemu, zostaje po jego.
const DAWNE_NAZWY = { catInfo: 'Informacje', catShop: 'Sklep', tkOrder: 'Tickety · Zakup', tkHelp: 'Tickety · Pomoc', tkReport: 'Tickety · Zgłoszenia', tkPartner: 'Tickety · Partnerstwa', tkClaimed: 'Anarchia Shop Przejęte', catPartner: 'Partnerstwa' };
const DAWNE_MIEJSCA = { rules: 'catStart', giveaways: 'catClient', kadra: 'catInfo', legit: 'catInfo', stats: 'catInfo', dailyStats: 'catInfo', lc: 'catShop', reviews: 'catShop' };
const DAWNE_KOLORY = { owner: 0xffffff, coowner: 0xe5e5e5, admin: 0xcfcfcf, mod: 0xbababa, support: 0xa8a8a8, trial: 0x969696, seller: 0xdcdcdc, realizator: 0x868686 };

// ───────────── ROLE ─────────────
// zespół dostaje nieszkodliwy znacznik („Priorytetowy rozmówca”) – dzięki niemu komendy ekipy widzi tylko ekipa; mod = komendy moderacji.
// Bot nie może dać uprawnienia, którego sam nie ma, więc wtedy je pomija.
const prawaRoli = (guild, def) => [def.team ? P.PrioritySpeaker : null, def.mod ? P.ModerateMembers : null].filter((x) => x && guild.members.me?.permissions?.has?.(x) !== false);

async function rola(guild, def, roles, wynik, auto) {
  const nazwa = roleName(def.name, def.emoji, def.raw);
  const prawa = prawaRoli(guild, def);
  const ist = (roles[def.key] && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => [nazwa, def.name, dawnaKategoria(def.name)].includes(r.name));
  if (!ist && auto && roles[def.key]) return null; // ktoś ją usunął
  if (ist) {
    roles[def.key] = ist.id;
    if (ist.editable) {
      const zmiany = { ...(ist.name !== nazwa ? { name: nazwa } : {}), ...(def.key in DAWNE_KOLORY && ist.color === DAWNE_KOLORY[def.key] && ist.color !== def.color ? { colors: { primaryColor: def.color } } : {}) };
      if (Object.keys(zmiany).length) await ist.edit({ ...zmiany, reason: POWOD }).catch((e) => console.error(`⚠️ Rola ${def.name}:`, e.message));
      if (prawa.length && !ist.permissions.has(prawa)) await ist.setPermissions(ist.permissions.add(...prawa), POWOD).catch((e) => console.error(`⚠️ Uprawnienia roli ${def.name}:`, e.message));
    }
    return ist;
  }
  // mentionable: false – inaczej klient mógłby na swoim kanale pingować całe rangi (bot i administracja i tak mogą)
  const r = await guild.roles.create({ name: nazwa, colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: false, permissions: prawa, reason: POWOD });
  roles[def.key] = r.id;
  wynik.role += 1;
  wynik.noweRole.push(r.id);
  return r;
}

// kolejność z configu tylko w miejscach, które zajmują NASZE elementy – cudze role i kategorie stoją dokładnie tam, gdzie stały (null = nic do zmiany)
function poukladaj(lista, miejsce) {
  const kolejka = lista.filter((x) => miejsce.has(x.id)).sort((a, b) => miejsce.get(a.id) - miejsce.get(b.id));
  let n = 0;
  const nowa = lista.map((x) => (miejsce.has(x.id) ? kolejka[n++] : x));
  return nowa.some((x, i) => x !== lista[i]) ? nowa : null;
}
// Numery dla ról pod botem (od dołu, miejsca 1…wolne). Tych nad botem Discord nie pozwala ruszyć nawet o jedno oczko, a po dołożeniu nowej roli
// potrafi zabraknąć miejsc. Role z tym samym numerem Discord układa po ID – starsza stoi wyżej – więc numerem dzielą się tylko pary, które i tak tak stoją.
function pozycje(odDolu, wolne) {
  let nadmiar = odDolu.length - wolne;
  let position = 1;
  const wynik = odDolu.map((r, n) => {
    if (n && nadmiar > 0 && BigInt(r.id) < BigInt(odDolu[n - 1].id)) nadmiar -= 1;
    else if (n) position += 1;
    return { role: r.id, position };
  });
  return nadmiar > 0 ? null : wynik; // null = rola bota stoi za nisko
}
// nowe role Discord dokłada na sam dół, więc bez tego „Moderator” byłby pod „Klientem”
async function ulozRole(guild, roles) {
  const moja = guild.members.me?.roles?.highest;
  const lista = [...guild.roles.cache.values()].filter((r) => r.id !== guild.id).sort((a, b) => a.position - b.position); // od dołu, bez @everyone
  const podBotem = lista.filter((r) => r.position < (moja?.position ?? 0));
  const wolno = new Set(podBotem.map((r) => r.id));
  const nasze = config.roles.map((d) => roles[d.key]).filter((id) => guild.roles.cache.has(id));
  const nowa = poukladaj(podBotem, new Map(nasze.map((id, n) => [id, -n]).filter(([id]) => wolno.has(id))));
  let blad = nasze.every((id) => wolno.has(id)) ? null : 'nasze role stoją nad rolą bota'; // takich bot nie nada ani nie ułoży
  if (nowa) {
    // za mało miejsca pod botem → ostatnia próba: numery od nowa dla całej listy (Discord zwykle odmawia i wtedy trzeba przeciągnąć rolę bota)
    const miejsca = pozycje(nowa, moja.rawPosition - 1) || [...nowa, ...lista.filter((r) => !wolno.has(r.id))].map((r, n) => ({ role: r.id, position: n + 1 }));
    blad = await guild.roles.setPositions(miejsca).then(() => blad, (e) => e.message);
  }
  if (blad) console.error(`⚠️ Kolejność ról: ${blad} – przeciągnij rolę bota na samą górę listy ról i odpal /setup jeszcze raz.`);
  return !blad;
}

// ───────────── UPRAWNIENIA ─────────────
function uprawnienia(guild, typ, role, botId, extra = []) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.Connect, P.MentionEveryone, P.ManageChannels, P.ManageMessages, P.ManageRoles, P.ManageWebhooks] };
  const dla = (klucze, allow, deny = []) => klucze.filter((k) => guild.roles.cache.has(role[k])).map((k) => ({ id: role[k], allow, ...(deny.length ? { deny } : {}) }));
  const admin = dla(['admin', 'coowner'], [...WIDZI, ...PISZE, P.ManageMessages]);
  const owner = dla(['owner'], [...WIDZI, ...PISZE]);
  const zarzad = [...admin, ...owner];
  const ukryty = { id: everyone, deny: [P.ViewChannel] };
  const czyta = (klucze) => dla(klucze, WIDZI, BEZ_PISANIA);
  const pisze = (klucze) => dla(klucze, [...WIDZI, ...PISZE], [...BEZ_PINGU, ...WATKI]);
  const mowi = (klucze) => [ukryty, ...dla(klucze, MOWI), ...dla(['admin', 'coowner', 'owner'], [...MOWI, P.MuteMembers, P.MoveMembers]), bot];
  switch (typ) {
    case 'gate': // weryfikacja: widzą nowe osoby, a po nadaniu roli kanał znika
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...dla(['member'], [], [P.ViewChannel]), ...zarzad, bot];
    case 'public': // zweryfikowani czytają
      return [ukryty, ...czyta(['member']), ...zarzad, bot];
    case 'list': // jak public, ale swój wpis widzą też osoby z listy (inaczej nie miałyby jak się odwołać)
      return [ukryty, ...czyta(['member', 'blacklisted', 'scammer']), ...zarzad, bot];
    case 'write': // zweryfikowani piszą
      return [ukryty, ...pisze(['member']), ...zarzad, bot];
    case 'partner': // zweryfikowani czytają, realizatorzy wrzucają reklamy
      return [ukryty, ...czyta(['member']), ...pisze(['realizator']), ...zarzad, bot];
    case 'realizator':
      return [ukryty, ...czyta(['realizator']), ...zarzad, bot];
    case 'seller': // sprzedawcy czytają
      return [ukryty, ...czyta(['seller']), ...zarzad, bot];
    case 'sellerWrite':
      return [ukryty, ...pisze(['seller']), ...zarzad, bot];
    case 'team': // cały zespół czyta
      return [ukryty, ...czyta(ZESPOL), ...zarzad, bot];
    case 'teamWrite':
      return [ukryty, ...pisze(ZESPOL), ...zarzad, bot];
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
    case 'ticket': // kategoria ticketów – widzą wybrane role (+ autor, dodawany przy tworzeniu)
      return [ukryty, ...dla(extra.filter((k) => k !== 'admin'), [...WIDZI, ...PISZE], BEZ_PINGU), ...zarzad, bot];
    default: // start: widzą wszyscy, nikt nie pisze
      return [{ id: everyone, allow: WIDZI, deny: BEZ_PISANIA }, ...zarzad, bot];
  }
}

// ───────────── KANAŁY ─────────────
// kanał z licznikiem poznajemy po nazwie bez liczby („🌟ヽopιnιεˑklιεntów➔12”)
const bezLicznika = (n) => String(n).split(SYM.link)[0];
async function kanal(guild, { key, nazwa, typ, parent, rodzaj = ChannelType.GuildText, extra, dawniej = [], dawnyParent }, mapa, wynik, role, auto) {
  const perms = uprawnienia(guild, typ, role, guild.client.user.id, extra);
  let ch = mapa[key] && (await guild.channels.fetch(mapa[key]).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && (bezLicznika(c.name) === bezLicznika(nazwa) || dawniej.includes(c.name)) && (rodzaj === ChannelType.GuildCategory || c.parentId === (parent || null)));
  if (!ch && auto && (mapa[key] || (!parent && rodzaj !== ChannelType.GuildCategory))) return null; // ktoś go usunął (albo całą jego kategorię)
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: perms, reason: POWOD });
    if (rodzaj !== ChannelType.GuildCategory) wynik.kanaly += 1; // kategorii nie liczymy jako kanałów
  } else if (!auto) {
    // sama aktualizacja nie rusza miejsca ani uprawnień kanałów, które ktoś ustawił po swojemu
    if (parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    await ch.permissionOverwrites.set(perms, POWOD).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  } else if (parent && dawnyParent && ch.parentId === dawnyParent && ch.parentId !== parent) {
    // stoi tam, gdzie bot go kiedyś postawił → przechodzi do nowej kategorii (uprawnienia bez zmian)
    await ch.setParent(parent, { lockPermissions: false }).then(() => (wynik.przeniesione += 1), (e) => console.error(`⚠️ Kategoria kanału ${key}:`, e.message));
  }
  // ranga, która doszła w tej wersji, dostaje swoje kanały; reszta uprawnień zostaje taka, jaka była
  const nowe = auto ? perms.filter((p) => wynik.noweRole.includes(p.id) && !ch.permissionOverwrites.cache.has(p.id)) : [];
  if (nowe.length) await ch.permissionOverwrites.set([...ch.permissionOverwrites.cache.values(), ...nowe], POWOD).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  if (dawniej.includes(ch.name)) await ch.setName(nazwa, POWOD).catch((e) => console.error(`⚠️ Nazwa ${key}:`, e.message));
  mapa[key] = ch.id;
  return ch;
}

// nasze kategorie w kolejności z configu (tickety pod config.ticketsAfter)
const kolejnoscKategorii = () => {
  const za = config.categories.findIndex((k) => k.key === config.ticketsAfter) + 1 || config.categories.length;
  return [...config.categories.slice(0, za), ...config.ticketCategories, ...config.categories.slice(za)];
};
async function ulozKategorie(guild, categories) {
  const lista = [...guild.channels.cache.filter((c) => c.type === ChannelType.GuildCategory).values()].sort((a, b) => a.position - b.position);
  const nowa = poukladaj(lista, new Map(kolejnoscKategorii().map((k, n) => [categories[k.key], n])));
  if (nowa) await guild.channels.setPositions(nowa.map((c, position) => ({ channel: c.id, position }))).catch((e) => console.error('⚠️ Kolejność kategorii:', e.message));
}

// kanały w kategorii w kolejności z configu (cudze stoją tam, gdzie stały)
async function ulozKanaly(guild, categories, channels) {
  const zmiany = [];
  for (const kat of config.categories) {
    const lista = [...guild.channels.cache.filter((c) => c.parentId && c.parentId === categories[kat.key]).values()].sort((a, b) => a.rawPosition - b.rawPosition || (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
    const nowa = poukladaj(lista, new Map(kat.channels.map((c, n) => [channels[c.key], n])));
    if (nowa) zmiany.push(...nowa.map((c, position) => ({ channel: c.id, position })));
  }
  if (zmiany.length) await guild.channels.setPositions(zmiany).catch((e) => console.error('⚠️ Kolejność kanałów:', e.message));
}

// nazwa serwera i jego ikona: nazwa tylko raz po każdej zmianie w configu (zmienisz ją na Discordzie → bot jej nie cofa), ikona tylko gdy serwer nie ma żadnej
async function nazwijSerwer(guild) {
  const nazwa = config.serverName ? serverName(config.serverName) : '';
  if (nazwa && state.get(guild.id).settings.serverName !== nazwa) {
    const ok = guild.name === nazwa || (await guild.setName(nazwa, POWOD).then(() => true, (e) => console.error('⚠️ Nazwa serwera:', e.message)));
    if (ok) await state.ustaw(guild.id, 'settings', 'serverName', nazwa);
  }
  if (!guild.icon && fs.existsSync(IKONA)) await guild.setIcon(IKONA, POWOD).catch((e) => console.error('⚠️ Ikona serwera:', e.message));
}

// w trakcie /setup bot robi dziesiątki kanałów i ról – logi serwera (serverlogs.js) wtedy milczą (zdarzenia Discorda dochodzą z opóźnieniem)
const trwa = new Map(); // guildId → do kiedy
const wTrakcie = (guildId) => (trwa.get(guildId) || 0) > Date.now();
const pracuje = (guildId) => trwa.get(guildId) === Infinity; // drugi /setup w tym samym czasie zdublowałby kanały
async function wCiszy(guild, fn) {
  trwa.set(guild.id, Infinity);
  try {
    return await fn();
  } finally {
    trwa.set(guild.id, Date.now() + 15000);
  }
}
const setup = (guild, opcje) => wCiszy(guild, () => wykonaj(guild, opcje));
const dawneNazwy = (k) => [dawnaKategoria(k.name), ...(DAWNE_NAZWY[k.key] ? [dawnaKategoria(DAWNE_NAZWY[k.key]), categoryName(DAWNE_NAZWY[k.key])] : [])];
async function wykonaj(guild, { panele = true, auto = false } = {}) {
  const s = await state.wczytaj(guild.id); // świeże dane z bazy
  const roles = { ...s.roles };
  const categories = { ...s.categories };
  const channels = { ...s.channels };
  const wynik = { role: 0, noweRole: [], kanaly: 0, panele: 0, przeniesione: 0 };
  await nazwijSerwer(guild);

  for (const def of config.roles) await rola(guild, def, roles, wynik, auto);
  await state.zapiszMapy(guild.id, { roles }); // zapis po rolach – jak coś padnie dalej, drugi /setup ich nie zdubluje
  wynik.kolejnosc = await ulozRole(guild, roles); // false = Discord odmówił, bo rola bota stoi za nisko

  const liczniki = require('./services/liczniki.js');
  for (const kat of config.categories) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.name), dawniej: dawneNazwy(kat), typ: kat.type, rodzaj: ChannelType.GuildCategory }, categories, wynik, roles, auto);
    for (const c of kat.channels) {
      const nazwa = c.counter ? await liczniki.nazwa(guild.id, c) : channelName(c.emoji, c.name);
      const ch = await kanal(guild, { key: c.key, nazwa, typ: c.type, parent: k?.id, dawnyParent: s.categories[DAWNE_MIEJSCA[c.key]], rodzaj: c.voice ? ChannelType.GuildVoice : ChannelType.GuildText }, channels, wynik, roles, auto);
      if (ch && c.counter && ch.name !== nazwa) await ch.setName(nazwa).catch(() => {});
    }
  }
  for (const tk of config.ticketCategories)
    await kanal(guild, { key: tk.key, nazwa: categoryName(tk.name), dawniej: dawneNazwy(tk), typ: 'ticket', rodzaj: ChannelType.GuildCategory, extra: tk.roles || ['admin'] }, categories, wynik, roles, auto);
  await state.zapiszMapy(guild.id, { categories, channels });
  await ulozKategorie(guild, categories);
  if (!auto || wynik.przeniesione) await ulozKanaly(guild, categories, channels);
  await require('./services/klodka.js').ulozTickety(guild);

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
    w.kanaly ? ui.row('Nowe Kanały', ui.code(w.kanaly), ui.e('hashtag')) : null,
    w.role ? ui.row('Nowe Role', ui.code(w.role), ui.e('korona')) : null,
    ui.row('Odświeżone Panele', ui.code(w.panele), ui.e('odswiez')),
    w.kolejnosc ? null : ui.row('Do Zrobienia', 'przeciągnij rolę bota __na samą górę__ i wpisz `/setup`', ui.e('uwaga')),
  ]);
  return true;
}

module.exports = { setup, aktualizuj, wTrakcie, wCiszy, pracuje, uprawnienia, pozycje, WERSJA };
