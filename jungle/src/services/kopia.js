// 🐒 JungleExchange︲KOPIA SERWERA: kanały, kategorie, rangi, uprawnienia i to, kto miał którą rangę. Kopie siedzą w MongoDB (kolekcja backups) i robią się same
// co config.guard.backup.everyH godzin, gdy coś się zmieniło. W pamięci jest też świeże zdjęcie serwera (co minutę), a skasowane rzeczy czekają w „koszu”
// razem z tym, co do nich należało – dzięki temu po ataku bot stawia je z powrotem dokładnie takie, jakie były. Wiadomości Discord nie oddaje.
const { createHash } = require('crypto');
const { ChannelType } = require('../lib.js');
const config = require('../config.js');
const state = require('../state.js');
const rangi = require('./rangi.js');
const registry = require('../panels/registry.js');
const { SNOWFLAKE } = require('../ids.js');
const { wCiszy, pracuje } = require('../setup.js');
const { Backup, Seller, Ticket, Quarantine } = require('../db/models');

const B = config.guard.backup;
const H = 60 * 60 * 1000;
const KAT = ChannelType.GuildCategory;
const GDZIE = ['roles', 'categories', 'channels'];
const spij = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────── opis kanału i rangi (zwykłe obiekty – takie idą do bazy) ─────────────
const nakladki = (ch) => [...(ch.permissionOverwrites?.cache.values() || [])].map((o) => ({ id: o.id, type: o.type, allow: String(o.allow.bitfield), deny: String(o.deny.bitfield) }));
const opisKanalu = (ch) => ({
  id: ch.id, name: ch.name, type: ch.type, parentId: ch.parentId || null, position: ch.rawPosition ?? 0, topic: ch.topic || null, nsfw: Boolean(ch.nsfw), slow: ch.rateLimitPerUser || 0,
  bitrate: ch.bitrate || null, limit: ch.userLimit || 0, perms: nakladki(ch),
});
const opisRangi = (r) => ({ id: r.id, name: r.name, color: r.colors?.primaryColor ?? r.color ?? 0, color2: r.colors?.secondaryColor ?? null, color3: r.colors?.tertiaryColor ?? null, hoist: r.hoist, mentionable: r.mentionable, permissions: String(r.permissions.bitfield), position: r.position });
function zdjecie(guild) {
  const s = state.get(guild.id);
  const roles = [...guild.roles.cache.values()].filter((r) => r.id !== guild.id && !r.managed).map(opisRangi);
  const members = Object.fromEntries(roles.map((r) => [r.id, []]));
  for (const m of guild.members.cache.values()) if (!m.user.bot) for (const id of m.roles.cache.keys()) members[id]?.push(m.id);
  const keys = Object.fromEntries(GDZIE.map((g) => [g, Object.fromEntries(Object.entries(s[g]).filter(([, id]) => SNOWFLAKE.test(id)))]));
  return { roles, channels: [...guild.channels.cache.values()].filter((c) => !c.isThread?.()).map(opisKanalu), members, keys };
}
const kluczOf = (keys, id) => {
  for (const gdzie of GDZIE) for (const [klucz, x] of Object.entries(keys?.[gdzie] || {})) if (x === id) return { gdzie, klucz };
  return null;
};
// co minutę: świeże zdjęcie do pamięci
const migawki = new Map(); // guildId → zdjęcie
const migawka = (guild) => migawki.set(guild.id, zdjecie(guild));

// ───────────── KOSZ: co właśnie zniknęło ─────────────
const kosz = new Map(); // „serwer:id” → { typ, dane, klucz, osoby, gdzie, at }
const zKosza = (guildId, id) => kosz.get(`${guildId}:${id}`);
// uprawnienia skasowanej rangi na kanałach (Discord kasuje je razem z nią)
const naKanalach = (channels, roleId) => channels.flatMap((c) => c.perms.filter((p) => p.id === roleId).map((p) => ({ channelId: c.id, allow: p.allow, deny: p.deny })));
function wyrzucony(co, typ) {
  const m = migawki.get(co.guild.id);
  const dane = typ === 'role' ? opisRangi(co) : opisKanalu(co);
  if (typ === 'channel' && !dane.parentId) dane.parentId = m?.channels.find((c) => c.id === co.id)?.parentId || null;
  const teraz = zdjecie(co.guild);
  kosz.set(`${co.guild.id}:${co.id}`, {
    typ,
    dane,
    klucz: kluczOf(teraz.keys, co.id) || kluczOf(m?.keys, co.id),
    osoby: typ === 'role' ? [...new Set([...co.members.keys(), ...(m?.members[co.id] || [])])] : [],
    gdzie: typ === 'role' ? naKanalach([...(m?.channels || []), ...teraz.channels.filter((c) => !m?.channels.some((x) => x.id === c.id))], co.id) : [],
    dzieci: dane.type === KAT ? [...new Set([...(m?.channels || []), ...teraz.channels].filter((c) => c.parentId === co.id).map((c) => c.id))] : [],
    at: Date.now(),
  });
}
const zeZdjecia = (z, id) => {
  const r = z.roles.find((x) => x.id === id);
  const c = !r && z.channels.find((x) => x.id === id);
  if (!r && !c) return null;
  return { typ: r ? 'role' : 'channel', dane: r || c, klucz: kluczOf(z.keys, id), osoby: (r && z.members?.[id]) || [], gdzie: r ? naKanalach(z.channels, id) : [], dzieci: c?.type === KAT ? z.channels.filter((x) => x.parentId === id).map((x) => x.id) : [] };
};
// skasowana rzecz: z kosza, a gdy bot był wtedy wyłączony – z ostatniej kopii w bazie
async function znajdz(guildId, id) {
  const jest = zKosza(guildId, id);
  if (jest) return jest;
  const b = await Backup.findOne({ guildId, $or: [{ 'channels.id': id }, { 'roles.id': id }] }).sort({ at: -1 }).lean();
  return b ? zeZdjecia(b, id) : null;
}

// ───────────── KOPIE W BAZIE ─────────────
// liczniki w nazwach („➔165”) i kolejność zmieniają się ciągle, więc nie liczą się jako zmiana
const odcisk = (z) => createHash('sha1').update(JSON.stringify([z.roles.map((r) => [r.id, r.name, r.permissions, r.color]), z.channels.map((c) => [c.id, c.name.replace(/\d+/g, ''), c.parentId, c.perms])])).digest('hex').slice(0, 16);
async function zrob(guild) {
  const z = zdjecie(guild);
  if (!z.channels.length) return null; // awaria Discorda
  const sig = odcisk(z);
  const ostatnia = await Backup.findOne({ guildId: guild.id }, { sig: 1 }).sort({ at: -1 }).lean();
  if (ostatnia?.sig === sig) return Backup.findByIdAndUpdate(ostatnia._id, { ...z, at: new Date() }, { returnDocument: 'after' }).lean();
  const nowa = await Backup.create({ guildId: guild.id, sig, ...z });
  const stare = await Backup.find({ guildId: guild.id }, { _id: 1 }).sort({ at: -1 }).skip(B.keep).lean();
  if (stare.length) await Backup.deleteMany({ _id: { $in: stare.map((b) => b._id) } });
  return nowa.toObject();
}
const kopie = (guildId) => Backup.aggregate([{ $match: { guildId } }, { $sort: { at: -1 } }, { $limit: 25 }, { $project: { at: 1, kanaly: { $size: '$channels' }, role: { $size: '$roles' } } }]);
const kopia = (guildId, id) => (/^[a-f\d]{24}$/.test(id) ? Backup.findOne({ _id: id, guildId }).lean() : null);
// czego z tej kopii brakuje na serwerze (zamknięte tickety nie są brakiem)
async function braki(guild, b) {
  const zniknely = b.channels.filter((c) => !guild.channels.cache.has(c.id));
  const zamkniete = new Set(await Ticket.distinct('channelId', { guildId: guild.id, channelId: { $in: zniknely.map((c) => c.id) }, status: 'closed', closeReason: { $ne: 'Kanał usunięty' } }));
  const jest = (c) => guild.channels.cache.some((x) => x.type === c.type && x.name.replace(/\d+/g, '') === c.name.replace(/\d+/g, '')); // to samo postawione od nowa, np. przez /setup
  return { role: b.roles.filter((r) => !guild.roles.cache.has(r.id) && !guild.roles.cache.some((x) => x.name === r.name)), kanaly: zniknely.filter((c) => !zamkniete.has(c.id) && !jest(c)) };
}

// co minutę: zdjęcie do pamięci i co kilka godzin kopia do bazy (nie w trakcie /setup i nie zaraz po ataku – kopia zepsutego serwera nic nie daje)
async function tick(guild) {
  if (pracuje(guild.id) || guild.available === false || !guild.channels.cache.size) return;
  migawka(guild);
  for (const [k, v] of kosz) if (Date.now() - v.at > 24 * H) kosz.delete(k);
  const { backupAt = 0, attackAt = 0 } = state.get(guild.id).settings.guard || {};
  if (Date.now() - backupAt < B.everyH * H || Date.now() - attackAt < H || !Object.keys(state.get(guild.id).channels).length) return;
  if (await zrob(guild)) await zapamietaj(guild.id, { backupAt: Date.now() });
}
const zapamietaj = (guildId, zmiany) => state.ustaw(guildId, 'settings', 'guard', { ...state.get(guildId).settings.guard, ...zmiany });

// ───────────── PRZYWRACANIE ─────────────
// lista: wynik „znajdz” → { role, kanaly, bledy }. Najpierw rangi, potem kategorie i kanały, na końcu uprawnienia, osoby, panele i tickety.
const odtworz = (guild, lista, powod) => poSetupie(guild, () => stawiaj(guild, lista.filter(Boolean), `${config.name} – ${powod}`));
// czeka, aż skończy się /setup albo inna naprawa (razem zrobiłyby kanały podwójnie), a logi serwera w tym czasie milczą
async function poSetupie(guild, fn) {
  for (let n = 0; n < 600 && pracuje(guild.id); n += 1) await spij(500);
  return wCiszy(guild, fn);
}
async function stawiaj(guild, lista, reason) {
  const wynik = { role: 0, kanaly: 0, bledy: 0 };
  const mapa = new Map(); // stare ID → nowe
  const nowe = (id) => mapa.get(id) || id;
  const blad = (co) => (err) => {
    console.error(`⚠️ Przywracanie (${co}):`, err.message);
    wynik.bledy += 1;
    return null;
  };
  const me = guild.members.me;
  const role = lista.filter((x) => x.typ === 'role').sort((a, b) => a.dane.position - b.dane.position);
  const kanaly = lista.filter((x) => x.typ === 'channel').sort((a, b) => (b.dane.type === KAT) - (a.dane.type === KAT) || a.dane.position - b.dane.position);
  const maAdmina = me.permissions.has('Administrator');

  // 1. rangi
  for (const x of role) {
    const { dane } = x;
    let r = guild.roles.cache.find((y) => y.name === dane.name && !y.managed && ![...mapa.values()].includes(y.id)); // druga próba po przerwaniu w połowie
    if (!r) {
      const prawa = BigInt(dane.permissions);
      r = await guild.roles
        .create({
          name: dane.name,
          colors: { primaryColor: dane.color, ...(dane.color2 ? { secondaryColor: dane.color2 } : {}), ...(dane.color3 ? { tertiaryColor: dane.color3 } : {}) },
          hoist: dane.hoist, mentionable: dane.mentionable, permissions: maAdmina ? prawa : prawa & me.permissions.bitfield, reason,
        })
        .catch(blad(`ranga ${dane.name}`));
      if (!r) continue;
      wynik.role += 1;
      const miejsce = Math.min(dane.position, me.roles.highest.position - 1);
      if (miejsce > 0 && r.position !== miejsce) await r.setPosition(miejsce, { reason }).catch(() => {});
    }
    mapa.set(dane.id, r.id);
    if (x.klucz) {
      await state.zapiszMapy(guild.id, { roles: { [x.klucz.klucz]: r.id } }); // od razu do bazy – inne moduły muszą znać nowe ID
      const def = config.roles.find((d) => d.key === x.klucz.klucz);
      const ikony = rangi.zapis(guild.id);
      delete ikony[x.klucz.klucz];
      if (def) await rangi.ubierz(guild, def, r, ikony, { reason });
      await state.ustaw(guild.id, 'settings', 'roleIcons', ikony);
    }
    await Quarantine.updateMany({ guildId: guild.id, roles: dane.id }, { $set: { 'roles.$': r.id } });
  }

  // 2. kategorie i kanały (z uprawnieniami, także tych rang, które właśnie wróciły)
  const prawaRang = role.flatMap((x) => x.gdzie.map((p) => ({ ...p, id: x.dane.id })));
  const perms = (dane) => {
    const wszystkie = [...dane.perms, ...prawaRang.filter((p) => p.channelId === dane.id && !dane.perms.some((o) => o.id === p.id)).map((p) => ({ ...p, type: 0 }))];
    return wszystkie.map((o) => ({ id: o.type === 0 ? nowe(o.id) : o.id, type: o.type, allow: BigInt(o.allow), deny: BigInt(o.deny) })).filter((o) => o.type !== 0 || guild.roles.cache.has(o.id));
  };
  const zrobione = [];
  for (const x of kanaly) {
    const { dane } = x;
    const parent = dane.parentId && guild.channels.cache.has(nowe(dane.parentId)) ? nowe(dane.parentId) : null;
    let ch = guild.channels.cache.find((c) => c.type === dane.type && c.name === dane.name && (c.parentId || null) === parent && ![...mapa.values()].includes(c.id));
    if (!ch) {
      const opis = { name: dane.name, type: dane.type, parent: parent || undefined, position: dane.position, permissionOverwrites: perms(dane), topic: dane.topic || undefined, nsfw: dane.nsfw, rateLimitPerUser: dane.slow || undefined, reason };
      if (dane.type === ChannelType.GuildVoice || dane.type === ChannelType.GuildStageVoice) Object.assign(opis, { bitrate: Math.min(dane.bitrate || 64000, guild.maximumBitrate || 96000), userLimit: dane.limit || undefined });
      ch = await guild.channels.create(opis).catch((err) => (dane.type === ChannelType.GuildText || dane.type === KAT ? blad(`kanał ${dane.name}`)(err) : guild.channels.create({ ...opis, type: ChannelType.GuildText, bitrate: undefined, userLimit: undefined }).catch(blad(`kanał ${dane.name}`))));
      if (!ch) continue;
      wynik.kanaly += 1;
    }
    mapa.set(dane.id, ch.id);
    zrobione.push({ ...x, ch });
    if (x.klucz) await state.zapiszMapy(guild.id, { [x.klucz.gdzie]: { [x.klucz.klucz]: ch.id } });
    if (dane.type !== KAT) continue;
    await Seller.updateMany({ guildId: guild.id, categoryId: dane.id }, { categoryId: ch.id });
    // kanały, które zostały, ale wypadły ze skasowanej kategorii
    for (const id of x.dzieci || []) {
      const dziecko = guild.channels.cache.get(id);
      if (dziecko && !dziecko.parentId) await dziecko.setParent(ch.id, { lockPermissions: false, reason }).catch(blad(`kategoria ${dane.name}`));
    }
  }

  // 3. uprawnienia przywróconych rang na kanałach, które przetrwały
  const stoja = new Map();
  for (const p of prawaRang) if (!mapa.has(p.channelId) && mapa.has(p.id) && guild.channels.cache.has(p.channelId)) stoja.set(p.channelId, [...(stoja.get(p.channelId) || []), p]);
  for (const [channelId, lista2] of stoja) {
    const ch = guild.channels.cache.get(channelId);
    const dodane = lista2.map((p) => ({ id: nowe(p.id), type: 0, allow: BigInt(p.allow), deny: BigInt(p.deny) }));
    const reszta = [...ch.permissionOverwrites.cache.values()].filter((o) => !dodane.some((d) => d.id === o.id) && (o.type !== 0 || guild.roles.cache.has(o.id)));
    await ch.permissionOverwrites.set([...reszta, ...dodane], reason).catch(blad(`uprawnienia ${ch.name}`));
  }
  await przepiszZamek(guild.id, mapa);

  // 4. panele wracają na swoje kanały, a tickety dostają nowe podsumowanie
  for (const { klucz, ch } of zrobione.filter((x) => x.klucz?.gdzie === 'channels'))
    for (const [panel, kanal] of Object.entries(config.panels || {})) if (kanal === klucz.klucz && registry.builder(panel)) await registry.sendPanel(ch, panel).catch(blad(`panel ${panel}`));
  for (const { dane, ch } of zrobione) await require('../modules/tickets.js').przywroc(guild, dane.id, ch).catch(blad(`ticket ${dane.name}`));

  // 5. rangi wracają do osób (jedno zapytanie na osobę)
  const komu = new Map();
  for (const x of role) if (mapa.has(x.dane.id)) for (const uid of x.osoby) komu.set(uid, [...(komu.get(uid) || []), mapa.get(x.dane.id)]);
  for (const [uid, noweRangi] of komu) {
    const m = guild.members.cache.get(uid);
    if (m && !require('./straz.js').wKwarantannie(guild.id, uid)) await m.roles.add(noweRangi, reason).catch(blad(`rangi osoby ${uid}`));
  }
  for (const x of lista) kosz.delete(`${guild.id}:${x.dane.id}`);
  migawka(guild);
  return wynik;
}
// serwer był zamknięty („Zamknij Serwer”) – przy otwieraniu bot szuka kanałów po ID, więc zapis też musi znać nowe
async function przepiszZamek(guildId, mapa) {
  const z = state.get(guildId).settings.zamek;
  if (!z || !mapa.size) return;
  const przed = Object.fromEntries(Object.entries(z.przed).map(([ch, o]) => [mapa.get(ch) || ch, o.map((x) => ({ ...x, id: mapa.get(x.id) || x.id }))]));
  await state.ustaw(guildId, 'settings', 'zamek', { ...z, przed });
}

module.exports = { zdjecie, migawka, wyrzucony, znajdz, zeZdjecia, zrob, kopie, kopia, braki, tick, zapamietaj, odtworz, poSetupie };
