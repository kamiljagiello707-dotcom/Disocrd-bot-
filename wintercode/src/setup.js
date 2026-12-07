// ❄️ WinterCode︲/setup – role, kategorie i kanały w stylu marki + świeże panele (stare znikają same). Drugi raz nic nie dubluje.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ChannelType, PermissionFlagsBits, PermissionsBitField } = require('./lib.js');
const config = require('./config.js');
const db = require('./db.js');
const { channelName, categoryName, voiceName, roleName } = require('./style/symbols.js');
const counters = require('./counters.js');
const registry = require('./panels/registry.js');

const P = PermissionFlagsBits;
const WIDZI = [P.ViewChannel, P.ReadMessageHistory];
const PISZE = [P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];
const GADA = [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.UseVAD];
const GLOSOWE = ['voice', 'voice-staff'];

// panele: klucz panelu → klucz kanału
const PANELE = [
  ['verify', 'verify'],
  ['invites', 'invites'],
  ['ideas', 'ideas'],
  ['pricing', 'pricing'],
  ['tickets', 'tickets'],
  ['reviews', 'reviews'],
  ['legit', 'legit'],
  ['shipping', 'shipping'],
  ['paydata', 'paydata'],
  ['portfolio', 'portfolio'],
  ['portfolioAdmin', 'portfolioAdmin'],
  ['team', 'team'],
  ['recruitment', 'recruitment'],
  ['rules', 'rules'],
  ['clientPanel', 'clientPanel'],
  ['giveawayAdmin', 'giveawayAdmin'],
  ['promoAdmin', 'promoAdmin'],
  ['codesAdmin', 'codesAdmin'],
  ['botSettings', 'botSettings'],
  ['earn', 'earn'],
  ['devPay', 'devPay'],
];

// kategorie: z configu + osobna (prywatna) kategoria na każdy typ ticketów („🤖︲Tickety Boty”, „🎧︲Tickety Pomoc”)
const wszystkieKategorie = () => {
  const { kluczKategorii } = require('./panels/tickets.js');
  const typy = [];
  for (const c of config.tickets.categories) {
    const key = kluczKategorii(c);
    const typ = typy.find((x) => x.key === key);
    // roles = rangi obsługi spoza ekipy (np. Grafik) – widzą kategorię swoich ticketów
    if (typ) typ.roles = [...new Set([...typ.roles, ...(c.roles || [])])];
    else typy.push({ key, emoji: c.kategoriaEmoji || c.channelEmoji || '🎫', name: c.kategoria || 'Tickety', private: true, channels: [], roles: [...(c.roles || [])] });
  }
  // kolejność: publiczne (Start, Sklep) → kategorie ticketów → prywatne (Administracja)
  const kat = config.setup.categories;
  return [...kat.filter((k) => !k.private), ...typy, ...kat.filter((k) => k.private)];
};

// uprawnienia rangi z configu (np. Developer: zarządzanie wiadomościami, wyciszanie) – nazwy jak w PermissionFlagsBits
const bityRangi = (def) => (def.perms ? new PermissionsBitField(def.perms.map((n) => P[n]).filter((b) => b !== undefined)) : null);
async function rola(guild, def, zapis, wynik) {
  const bity = bityRangi(def);
  const nazwa = roleName(def.name);
  const ist = (zapis.roles[def.key] && (await guild.roles.fetch(zapis.roles[def.key]).catch(() => null))) || guild.roles.cache.find((r) => r.name === nazwa || r.name === def.name);
  if (ist) {
    zapis.roles[def.key] = ist.id;
    // stara nazwa → nowy styl („ヽWıntεrCodε™ • Developer”)
    if (config.names?.sync !== false && ist.name !== nazwa && ist.editable !== false && ist.setName) {
      await ist.setName(nazwa, `${config.name} – /setup`).then(() => (wynik.nazwy += 1)).catch((e) => console.error(`⚠️ Nazwa rangi ${def.name}:`, e.message));
    }
    // ranga już jest → pilnujemy tylko uprawnień (jak bot może ją edytować)
    if (bity && config.setup.syncRolePerms !== false && ist.editable !== false && ist.permissions?.bitfield !== bity.bitfield) {
      await ist
        .setPermissions(bity, `${config.name} – /setup`)
        .then(() => (wynik.uprawnienia += 1))
        .catch((e) => console.error(`⚠️ Uprawnienia rangi ${def.name}:`, e.message));
    }
    return ist;
  }
  const r = await guild.roles.create({ name: nazwa, color: def.color, hoist: Boolean(def.hoist), mentionable: false, permissions: bity ?? undefined, reason: `${config.name} – /setup` });
  zapis.roles[def.key] = r.id;
  wynik.role += 1;
  wynik.noweRangi.add(r.id);
  return r;
}

// ikony rang (serwer z 7+ boostami): plik ikony-rang/<klucz>.png • Twoja własna ikona zostaje,
// a podmieniamy tylko tę, którą sami wstawiliśmy (gdy zmienisz plik)
async function ikonyRang(guild, zapis, wynik) {
  const cfg = config.setup.roleIcons || {};
  if (cfg.enabled === false || !guild.features?.includes('ROLE_ICONS')) return;
  const folder = path.join(__dirname, '..', cfg.folder || 'ikony-rang');
  zapis.icons ||= {};
  const cele = config.setup.roles.map((d) => [d.key, guild.roles.cache.get(zapis.roles[d.key])]);
  if (cfg.booster !== false) cele.push(['booster', guild.roles.premiumSubscriberRole]);
  for (const [klucz, r] of cele) {
    const plik = path.join(folder, `${klucz}.png`);
    if (!r || r.editable === false || !r.setIcon || !fs.existsSync(plik)) continue;
    const buf = fs.readFileSync(plik);
    const sha = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
    const byl = zapis.icons[r.id];
    const nasza = Boolean(byl?.sha) && r.icon === byl.icon;
    if (r.icon && !nasza) continue; // ktoś dał swoją ikonę – nie ruszamy
    if (nasza && byl.sha === sha) continue; // już stoi aktualna
    await r
      .setIcon(buf, `${config.name} – /setup`)
      .then((nowa) => {
        zapis.icons[r.id] = { sha, icon: nowa?.icon ?? r.icon };
        wynik.ikony += 1;
      })
      .catch((e) => console.error(`⚠️ Ikona rangi ${klucz}:`, e.message));
  }
}

// nowa ranga ląduje nad tą, która jest niżej w configu (np. Właściciel nad Developerem)
async function ustawKolejnosc(guild, zapis, wynik) {
  const lista = config.setup.roles;
  for (let i = lista.length - 2; i >= 0; i -= 1) {
    const r = guild.roles.cache.get(zapis.roles[lista[i].key]);
    const nizej = guild.roles.cache.get(zapis.roles[lista[i + 1].key]);
    if (r && nizej && wynik.noweRangi.has(r.id) && (r.position ?? 0) <= (nizej.position ?? 0)) await r.setPosition?.(nizej.position + 1).catch(() => {});
  }
}

// nadpisania kanału: dopisujemy tylko to, czego brakuje (Twoje własne ustawienia na kanale zostają)
const NAZWA_BITU = Object.fromEntries(Object.entries(P).map(([n, b]) => [String(b), n]));
async function synchronizuj(ch, lista) {
  let zmiany = 0;
  for (const o of lista) {
    const teraz = ch.permissionOverwrites?.cache?.get(o.id);
    const allow = o.allow || [];
    const deny = o.deny || [];
    if (teraz && allow.every((b) => teraz.allow?.has(b)) && deny.every((b) => teraz.deny?.has(b))) continue;
    const zmiana = Object.fromEntries([...allow.map((b) => [NAZWA_BITU[String(b)], true]), ...deny.map((b) => [NAZWA_BITU[String(b)], false])]);
    await ch.permissionOverwrites
      .edit(o.id, zmiana, { reason: `${config.name} – /setup` })
      .then(() => (zmiany += 1))
      .catch((e) => console.error(`⚠️ Uprawnienia kanału ${ch.name}:`, e.message));
  }
  return zmiany;
}

// reszta serwera (Twoje stare kanały): bez weryfikacji ich nie widać, po weryfikacji – tak. Prywatne zostają prywatne.
const TYPY_KANALOW = [ChannelType.GuildCategory, ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildStageVoice, ChannelType.GuildMedia];
async function ukryjReszte(guild, zapis, memberId, staffIds) {
  const nasze = new Set([...Object.values(zapis.channels), ...Object.values(zapis.categories)]);
  const tk = db.load('tickets');
  for (const t of Object.values(tk.open || {})) nasze.add(t.channelId);
  for (const id of Object.values(tk.claimCats || {})) nasze.add(id);
  const everyone = guild.roles.everyone;
  const kanaly = await guild.channels.fetch().catch(() => guild.channels.cache);
  let ile = 0;
  for (const ch of [...kanaly.values()]) {
    if (!ch || nasze.has(ch.id) || (ch.parentId && nasze.has(ch.parentId)) || !TYPY_KANALOW.includes(ch.type)) continue;
    const widzi = ch.permissionsFor ? ch.permissionsFor(everyone)?.has(P.ViewChannel) : !ch.permissionOverwrites?.cache?.get(everyone.id)?.deny?.has(P.ViewChannel);
    if (!widzi) continue; // prywatny kanał – nie ruszamy
    const lista = [{ id: everyone.id, deny: [P.ViewChannel] }, { id: memberId, allow: [P.ViewChannel] }, ...staffIds.map((id) => ({ id, allow: [P.ViewChannel] }))];
    if (await synchronizuj(ch, lista)) ile += 1;
  }
  return ile;
}

// memberId = rola Zweryfikowany → kanał widać dopiero po weryfikacji (verify.hideServer + kategoria z verified: true)
// staffIds = cała ekipa (Zarząd, Developer, Support) – widzi i pisze wszędzie
function uprawnienia(guild, typ, staffIds, botId, memberId = null) {
  const everyone = guild.roles.everyone.id;
  const ekipa = [].concat(staffIds || []).filter(Boolean);
  const bot = { id: botId, allow: [...WIDZI, ...PISZE, P.ManageChannels, P.ManageMessages, ...(GLOSOWE.includes(typ) ? [P.Connect] : [])] };
  const staff = ekipa.map((id) => ({ id, allow: GLOSOWE.includes(typ) ? [...GADA, P.MuteMembers, P.MoveMembers] : [...WIDZI, ...PISZE, P.ManageMessages] }));
  if (typ === 'staff' || typ === 'private' || typ === 'voice-staff') return [{ id: everyone, deny: [P.ViewChannel] }, ...staff, bot];
  const kto = memberId || everyone; // kto widzi: Zweryfikowany (serwer ukryty) albo wszyscy
  const ukryj = memberId ? [{ id: everyone, deny: [P.ViewChannel, P.SendMessages, P.AddReactions, P.Connect] }] : [];
  if (typ === 'public-cat') return memberId ? [...ukryj, { id: memberId, allow: WIDZI }, ...staff, bot] : [bot];
  if (typ === 'voice') return [...ukryj, { id: kto, allow: GADA }, ...staff, bot];
  if (typ === 'chat') return [...ukryj, { id: kto, allow: [...WIDZI, ...PISZE] }, ...staff, bot]; // czat: piszą, pliki, reakcje
  if (typ === 'write') return [...ukryj, { id: kto, allow: [...WIDZI, P.SendMessages], deny: [P.AddReactions] }, ...staff, bot]; // reagują tylko istniejącymi
  return [...ukryj, { id: kto, allow: WIDZI, deny: [P.SendMessages, P.AddReactions] }, ...staff, bot]; // public: czytają, nie piszą
}

// zmiana nazwy na nowy styl – Discord pozwala na 2 zmiany na 10 min, więc nie czekamy w kolejce dłużej niż 8 s
async function zmienNazwe(ch, nazwa, wynik) {
  if (config.names?.sync === false || !ch.setName || ch.name === nazwa) return;
  const ok = await Promise.race([ch.setName(nazwa, `${config.name} – /setup`).then(() => true).catch(() => false), new Promise((r) => setTimeout(() => r(false), 8000).unref?.())]);
  if (ok) wynik.nazwy += 1;
}

async function kanal(guild, { key, nazwa, typ, parent, rodzaj = ChannelType.GuildText, przeniesPod, memberId, licznik }, zapis, gdzie, wynik, staffIds) {
  const id = zapis[gdzie][key];
  const cel = rodzaj === ChannelType.GuildText ? nazwa.toLowerCase() : nazwa;
  let ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) ch = guild.channels.cache.find((c) => c.type === rodzaj && c.name === cel && (rodzaj !== ChannelType.GuildText || c.parentId === (parent || null)));
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: rodzaj, parent: parent || undefined, permissionOverwrites: uprawnienia(guild, typ, staffIds, guild.client.user.id, memberId), reason: `${config.name} – /setup` });
    wynik.kanaly += 1;
  } else {
    if (przeniesPod && ch.parentId !== przeniesPod) await ch.setParent(przeniesPod, { lockPermissions: false }).catch(() => {});
    if (!licznik) await zmienNazwe(ch, cel, wynik); // licznik przemianuje się sam (kolejka liczników)
    // kanał już jest → dopilnuj uprawnień (np. po włączeniu ukrywania serwera przed weryfikacją)
    wynik.uprawnienia += await synchronizuj(ch, uprawnienia(guild, typ, staffIds, guild.client.user.id, memberId));
  }
  zapis[gdzie][key] = ch.id;
  return ch;
}

async function setup(guild, { panele = true } = {}) {
  const zapis = db.load('setup');
  zapis.roles ||= {};
  zapis.channels ||= {};
  zapis.categories ||= {};
  const wynik = { role: 0, kanaly: 0, panele: 0, usuniete: 0, uprawnienia: 0, ukryte: 0, nazwy: 0, ikony: 0, noweRangi: new Set() };
  for (const def of config.setup.roles) await rola(guild, def, zapis, wynik);
  await ustawKolejnosc(guild, zapis, wynik);
  await ikonyRang(guild, zapis, wynik);
  db.save('setup');
  // Właściciel serwera dostaje rangę „Właściciel” (pokazuje się w Naszej Kadrze)
  if (zapis.roles.owner && guild.ownerId) {
    const wl = await guild.members.fetch(guild.ownerId).catch(() => null);
    if (wl && !wl.roles?.cache?.has(zapis.roles.owner)) await wl.roles.add(zapis.roles.owner).catch(() => {});
  }
  const staffIds = [...new Set((config.setup.staffRoles || ['staff']).map((k) => zapis.roles[k]).filter(Boolean))];
  // boty na serwerze → ranga „Boty”
  if (zapis.roles.bots && config.setup.botsRole !== false) {
    const wszyscy = await guild.members.fetch().catch(() => guild.members.cache);
    for (const m of [...wszyscy.values()].filter((x) => x.user?.bot && x.id !== guild.client.user.id && !x.roles?.cache?.has(zapis.roles.bots))) await m.roles.add(zapis.roles.bots).catch(() => {});
  }
  const ukryte = config.verify?.enabled && config.verify?.hideServer ? zapis.roles.member : null;
  // ekipa + dodatkowe rangi z configu (np. Grafik na „czat ekipy” i „rozliczenia”) – reszta kanałów ekipy dla nich zamknięta
  const zDodatkowymi = (roles) => [...new Set([...staffIds, ...(roles || []).map((k) => zapis.roles[k]).filter(Boolean)])];
  for (const kat of wszystkieKategorie()) {
    const memberId = kat.verified ? ukryte : null;
    const k = await kanal(guild, { key: kat.key, nazwa: categoryName(kat.emoji, kat.name), typ: kat.private ? 'private' : 'public-cat', rodzaj: ChannelType.GuildCategory, memberId }, zapis, 'categories', wynik, zDodatkowymi(kat.roles));
    for (const c of kat.channels) {
      const glos = GLOSOWE.includes(c.type);
      // głosowe: „🔊ヽPogadanka” (spacje i wielkie litery zostają) • tekstowe: „💬ヽczat”
      const nazwa = c.counter ? counters.nazwa(c.counter) : glos ? voiceName(c.emoji, c.name) : channelName(c.emoji, c.name);
      await kanal(guild, { key: c.key, nazwa, typ: c.type, parent: k.id, przeniesPod: k.id, memberId, licznik: Boolean(c.counter), rodzaj: glos ? ChannelType.GuildVoice : ChannelType.GuildText }, zapis, 'channels', wynik, zDodatkowymi(c.roles));
    }
  }
  db.save('setup');
  if (ukryte && config.verify?.hideOther !== false) wynik.ukryte = await ukryjReszte(guild, zapis, ukryte, staffIds);
  if (panele) {
    for (const [klucz, kanalKey] of PANELE) {
      const ch = await guild.channels.fetch(zapis.channels[kanalKey]).catch(() => null);
      if (!ch) continue;
      const msg = await registry.sendPanel(ch, klucz, { czysto: true }).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
      if (!msg) continue;
      wynik.panele += 1;
      wynik.usuniete += msg.usuniete || 0;
    }
  }
  return wynik;
}

module.exports = { setup, uprawnienia, synchronizuj, ukryjReszte, PANELE };
