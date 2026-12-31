// 🍂 LeafCode︲/setup – role, kategorie i kanały w stylu marki, uprawnienia, kategorie ticketów, liczniki i panele.
// Wszystko ląduje w MongoDB (kolekcja guilds). Drugi /setup niczego nie dubluje: znajduje swoje rzeczy po ID z bazy
// albo po nazwie i tylko poprawia uprawnienia, rodzica, nazwę i kolejność. Cudzych ról i kanałów nie rusza.
// AKTUALIZACJA: po wgraniu nowej wersji bot przy starcie robi to sam (auto) – dokłada nowe kanały i role i przemalowuje panele.
// Zmieniona nazwa albo miejsce kanału w configu też wchodzi samo (raz). Nazwy, którą ktoś potem zmieni ręcznie, bot już nie cofa.
// Niczego przy tym nie wskrzesza: kanał albo rola, którą ktoś usunął, zostaje usunięta (wraca dopiero po ręcznym /setup).
const fs = require('fs');
const path = require('path');
const { ChannelType, PermissionFlagsBits } = require('./lib.js');
const config = require('./config.js');
const state = require('./state.js');
const { channelName, bezLicznika, categoryName } = require('./style/symbols.js');
const rangi = require('./services/rangi.js');
const registry = require('./panels/registry.js');
const ui = require('./style/ui.js');
const { log } = require('./logs.js');
const { SNOWFLAKE } = require('./ids.js');
const liczniki = require('./services/liczniki.js');
const klodka = require('./services/klodka.js');
const { Seller } = require('./db/models');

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
const ZESPOL = ['mod', 'support', 'helper', 'trial', 'middleman', 'seller'];

// ───────────── ROLE ─────────────
// zespół dostaje nieszkodliwy znacznik („Priorytetowy rozmówca”) – dzięki niemu komendy zespołu widzi tylko zespół; mod = komendy moderacji.
// Bot nie może dać uprawnienia, którego sam nie ma, więc wtedy je pomija.
const prawaRoli = (guild, def) => [def.team ? P.PrioritySpeaker : null, def.mod ? P.ModerateMembers : null].filter((x) => x && guild.members.me?.permissions?.has?.(x) !== false);

async function rola(guild, def, roles, wynik, auto) {
  const nazwy = rangi.znane(def);
  const prawa = prawaRoli(guild, def);
  const ist = def.booster ? rangi.boosterow(guild) : (SNOWFLAKE.test(roles[def.key]) && (await guild.roles.fetch(roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => nazwy.includes(r.name));
  if (!ist && (def.booster || (auto && roles[def.key]))) return null; // nikt jeszcze nie boostuje albo ktoś tę rolę usunął
  if (ist) {
    roles[def.key] = ist.id;
    await rangi.ubierz(guild, def, ist, wynik.ikony, { reason: POWOD });
    if (ist.editable && prawa.length && !ist.permissions.has(prawa)) await ist.setPermissions(ist.permissions.add(...prawa), POWOD).catch((e) => console.error(`⚠️ Uprawnienia roli ${def.name}:`, e.message));
    return ist;
  }
  // mentionable: false – inaczej klient mógłby na swoim kanale pingować całe rangi (bot i administracja i tak mogą)
  const r = await guild.roles.create({ name: rangi.nazwa(guild, def), colors: { primaryColor: def.color }, hoist: Boolean(def.hoist), mentionable: false, permissions: prawa, reason: POWOD });
  roles[def.key] = r.id;
  wynik.role += 1;
  wynik.noweRole.push(r.id);
  await rangi.ubierz(guild, def, r, wynik.ikony, { reason: POWOD });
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
    case 'stat': // licznik na kanale głosowym: widać go, ale nikt nie wejdzie
      return [{ id: everyone, deny: [P.ViewChannel, P.Connect] }, ...dla(['member', 'admin', 'coowner', 'owner'], [P.ViewChannel], [P.Connect]), bot];
    case 'seller': // developerzy czytają
      return [ukryty, ...czyta(['seller']), ...zarzad, bot];
    case 'sellerWrite':
      return [ukryty, ...pisze(['seller']), ...zarzad, bot];
    case 'vip': // stali klienci (config.vipZone) czytają
      return [ukryty, ...czyta(config.vipZone), ...zarzad, bot];
    case 'vipWrite':
      return [ukryty, ...pisze(config.vipZone), ...zarzad, bot];
    case 'vipVoice':
      return mowi(config.vipZone);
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
// kanał z licznikiem poznajemy po nazwie bez liczby (licznik na końcu nazwy, np. „opinie: 12”)
async function kanal(guild, { key, nazwa, typ, parent, kat = '', rodzaj = ChannelType.GuildText, extra }, mapa, wynik, role, auto) {
  const uklad = `${kat}|${bezLicznika(nazwa)}`; // gdzie i jak ma się nazywać wg configu
  const nowyUklad = wynik.uklad[key] !== uklad;
  const perms = uprawnienia(guild, typ, role, guild.client.user.id, extra);
  let ch = SNOWFLAKE.test(mapa[key]) && (await guild.channels.fetch(mapa[key]).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && bezLicznika(c.name) === bezLicznika(nazwa) && (rodzaj === ChannelType.GuildCategory || c.parentId === (parent || null)));
  if (!ch && auto && (mapa[key] || (!parent && rodzaj !== ChannelType.GuildCategory))) return null; // ktoś go usunął (albo całą jego kategorię)
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: perms, reason: POWOD });
    if (rodzaj !== ChannelType.GuildCategory) wynik.kanaly += 1; // kategorii nie liczymy jako kanałów
  } else {
    // sama aktualizacja przenosi i nazywa tylko to, co zmieniło się w configu – reszta stoi tak, jak ktoś ją ustawił
    if (parent && ch.parentId !== parent && (nowyUklad || !auto)) await ch.setParent(parent, { lockPermissions: false, reason: POWOD }).then(() => (wynik.przeniesione += 1), (e) => console.error(`⚠️ Kategoria kanału ${key}:`, e.message));
    if (nowyUklad && ch.name !== nazwa) {
      await liczniki.zmienTeraz(ch, nazwa, POWOD);
      wynik.nazwy += 1;
    }
    if (!auto) await ch.permissionOverwrites.set(perms, POWOD).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  }
  // ranga, która doszła w tej wersji, dostaje swoje kanały; reszta uprawnień zostaje taka, jaka była
  const nowe = auto ? perms.filter((p) => wynik.noweRole.includes(p.id) && !ch.permissionOverwrites.cache.has(p.id)) : [];
  if (nowe.length) await ch.permissionOverwrites.set([...ch.permissionOverwrites.cache.values(), ...nowe], POWOD).catch((e) => console.error(`⚠️ Uprawnienia ${key}:`, e.message));
  mapa[key] = ch.id;
  wynik.uklad[key] = uklad;
  return ch;
}

// kategoria, której nie ma już w configu, a jej kanały stoją w innych: pusta znika, z czymkolwiek w środku zostaje
async function posprzatajKategorie(guild, categories, wynik) {
  const znane = new Set([...config.categories, ...config.ticketCategories].map((k) => k.key));
  for (const key of Object.keys(categories).filter((k) => !znane.has(k))) {
    const ch = SNOWFLAKE.test(categories[key]) && (await guild.channels.fetch(categories[key]).catch(() => null));
    if (ch && guild.channels.cache.some((c) => c.parentId === ch.id)) continue;
    if (ch && !(await ch.delete(POWOD).then(() => true, (e) => console.error(`⚠️ Kategoria ${key}:`, e.message)))) continue;
    delete categories[key];
    delete wynik.uklad[key];
    await state.usun(guild.id, 'categories', key);
  }
}

// nasze kategorie w kolejności z configu (tickety pod config.ticketsAfter, a zaraz pod nimi kategorie developerów)
async function ulozKategorie(guild, categories) {
  const za = config.categories.findIndex((k) => k.key === config.ticketsAfter) + 1 || config.categories.length;
  const id = (lista) => lista.map((k) => categories[k.key]);
  const swoje = await Seller.find({ guildId: guild.id, categoryId: { $ne: null } }, { categoryId: 1 }).sort({ createdAt: 1 }).lean();
  const kolejnosc = [...id(config.categories.slice(0, za)), ...id(config.ticketCategories), ...swoje.map((s) => s.categoryId), ...id(config.categories.slice(za))];
  const lista = [...guild.channels.cache.filter((c) => c.type === ChannelType.GuildCategory).values()].sort((a, b) => a.position - b.position);
  const nowa = poukladaj(lista, new Map(kolejnosc.map((kat, n) => [kat, n])));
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
  const nazwa = String(config.serverName || '').slice(0, 100);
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
async function wykonaj(guild, { panele = true, auto = false } = {}) {
  const s = await state.wczytaj(guild.id); // świeże dane z bazy
  const roles = { ...s.roles };
  const categories = { ...s.categories };
  const channels = { ...s.channels };
  const wynik = { role: 0, noweRole: [], kanaly: 0, nazwy: 0, przeniesione: 0, panele: 0, ikony: rangi.zapis(guild.id), uklad: { ...s.settings.uklad } };
  await nazwijSerwer(guild);

  for (const def of config.roles) await rola(guild, def, roles, wynik, auto);
  await state.zapiszMapy(guild.id, { roles, settings: { roleIcons: wynik.ikony, roleMode: rangi.tryb(guild) } }); // zapis po rolach – jak coś padnie dalej, drugi /setup ich nie zdubluje
  wynik.kolejnosc = await ulozRole(guild, roles); // false = Discord odmówił, bo rola bota stoi za nisko

  for (const kat of config.categories) {
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.emoji, kat.name), typ: kat.type, rodzaj: ChannelType.GuildCategory }, categories, wynik, roles, auto);
    for (const c of kat.channels) {
      const nazwa = c.counter ? await liczniki.nazwa(guild, c) : channelName(c.emoji, c.name);
      const ch = await kanal(guild, { key: c.key, nazwa, typ: c.type, parent: k?.id, kat: kat.key, rodzaj: c.voice ? ChannelType.GuildVoice : ChannelType.GuildText }, channels, wynik, roles, auto);
      if (ch && c.counter) liczniki.zmien(ch, nazwa);
    }
  }
  for (const tk of config.ticketCategories)
    await kanal(guild, { key: tk.key, nazwa: categoryName(tk.emoji, tk.name), typ: 'ticket', rodzaj: ChannelType.GuildCategory, extra: tk.roles || ['admin'] }, categories, wynik, roles, auto);
  await posprzatajKategorie(guild, categories, wynik);
  await state.zapiszMapy(guild.id, { categories, channels, settings: { uklad: wynik.uklad } });
  await require('./services/katalog.js').zasiej(guild.id); // oferta startowa – tylko za pierwszym razem
  await ulozKategorie(guild, categories);
  if (!auto || wynik.kanaly || wynik.przeniesione) await ulozKanaly(guild, categories, channels);
  await klodka.nazwijKategorie(guild);
  await klodka.ulozTickety(guild);
  await require('./services/zamek.js').domknij(guild);

  if (config.botNick && guild.members.me && guild.members.me.nickname !== config.botNick) await guild.members.me.setNickname(config.botNick).catch(() => {});

  if (panele) {
    await registry.sprzatnij(guild);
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
  await state.ustaw(guild.id, 'settings', 'guard', { ...state.get(guild.id).settings.guard, backupAt: 0 }); // kopia serwera od razu z nowym układem
  console.log(`✅ Serwer zaktualizowany: nowe role ${w.role}, nowe kanały ${w.kanaly}, nowe nazwy ${w.nazwy}, panele ${w.panele}`);
  await log(guild, 'serwer', 'Aktualizacja bota', [
    w.kanaly ? ui.row('Nowe kanały', ui.code(w.kanaly), ui.e('hashtag')) : null,
    w.nazwy ? ui.row('Nowe nazwy', ui.code(w.nazwy), ui.e('zmiana')) : null,
    w.role ? ui.row('Nowe role', ui.code(w.role), ui.e('korona')) : null,
    ui.row('Odświeżone panele', ui.code(w.panele), ui.e('odswiez')),
    w.kolejnosc ? null : ui.row('Do zrobienia', 'przeciągnij rolę bota na samą górę i wpisz `/setup`', ui.e('uwaga')),
  ]);
  return true;
}

module.exports = { setup, aktualizuj, wTrakcie, wCiszy, pracuje, uprawnienia, pozycje, WERSJA };
