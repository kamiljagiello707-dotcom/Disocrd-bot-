// 🔮 Aurabot︲stawianie serwera z projektu i cofanie. Każdy utworzony kanał i rola od razu trafia do bazy, więc nawet po restarcie w połowie da się to cofnąć.
const { ChannelType, PermissionFlagsBits: P, GuildFeature } = require('../lib.js');
const { Budowa, Kopia } = require('../db/modele.js');
const serwery = require('../serwery.js');
const kanaly = require('../kanaly.js');
const kopia = require('./kopia.js');
const { grupaKategorii } = require('./plan.js');
const { nazwy, rdzen } = require('../style/symbole.js');
const { hexNaLiczbe, paleta } = require('../grafika/kolory.js');
const emotki = require('../style/emotki.js');
const silnik = require('../moduly.js');

const b = (...l) => l.reduce((a, x) => a | x, 0n);
const MOD = b(P.ManageMessages, P.PinMessages, P.KickMembers, P.ModerateMembers, P.MoveMembers, P.MuteMembers, P.ManageNicknames);
const ADMIN = b(MOD, P.BanMembers, P.ViewAuditLog, P.MentionEveryone);
// AI wybiera tylko poziom, a konkretne uprawnienia są stałe (administratora bot nie daje nikomu)
const PRAWA = { zarzad: b(ADMIN, P.ManageGuild, P.ManageChannels, P.ManageRoles), admin: ADMIN, mod: MOD, pomoc: P.ManageMessages };

async function nowaBudowa(guild, userId, rodzaj, nazwa) {
  const g = await serwery.daj(guild);
  const d = await Budowa.create({ guildId: guild.id, userId, rodzaj, nazwa, przed: { marka: g.marka, opis: g.opis, typ: g.typ, kanaly: g.kanaly, kategorie: g.kategorie, role: g.role, ekipa: g.ekipa, moduly: g.moduly } });
  return { d, zapisz: (typ, id) => Budowa.updateOne({ _id: d._id }, { $push: { zrobione: { typ, id } } }) };
}

// plan → role, kategorie i kanały. odNowa: stare kanały znikają (po zrobieniu kopii), role i osoby zostają
async function postaw(guild, userId, plan, { odNowa = false, dodatek = false, postep = async () => {}, opis = '', typ } = {}) {
  const { d: budowa, zapisz } = await nowaBudowa(guild, userId, odNowa ? 'od nowa' : dodatek ? 'dodatek' : 'serwer', plan.nazwa);
  const g0 = await serwery.daj(guild);
  const stare = odNowa ? [...guild.channels.cache.values()].filter((c) => !c.isThread?.()) : [];
  if (odNowa) {
    await postep('Robię **kopię** obecnego __serwera__');
    const k = await kopia.zrob(guild, `Przed: ${plan.nazwa}`, userId, true);
    await Budowa.updateOne({ _id: budowa._id }, { kopiaId: String(k._id) });
  }
  const marka = dodatek ? serwery.marka(guild, g0) : { ...g0.marka, nazwa: plan.nazwa, emoji: plan.emoji, kolor: plan.kolor, styl: plan.styl, tlo: plan.tlo };
  if (!dodatek) await serwery.ustaw(guild, { marka, opis: opis || g0.opis || '', ...(typ && { typ }) });
  const n = nazwy(marka);
  const me = guild.members.me;

  // ── role ──
  const role = { ...g0.role };
  const ekipa = { ...g0.ekipa };
  const nowe = [];
  const moc = me.permissions.bitfield;
  for (const [i, r] of plan.role.entries()) {
    await postep(`Tworzę **role**: \`${i + 1} z ${plan.role.length}\``);
    let x = guild.roles.cache.find((y) => !y.managed && y.id !== guild.id && rdzen(y.name) === rdzen(r.nazwa));
    if (!x) {
      x = await guild.roles.create({ name: n.rola(r.emoji, r.nazwa), colors: { primaryColor: hexNaLiczbe(r.kolor) }, permissions: (PRAWA[r.poziom] || 0n) & moc, hoist: r.poziom !== 'czlonek', reason: 'Aurabot – projekt serwera' });
      await zapisz('rola', x.id);
      nowe.push(x);
    }
    if (PRAWA[r.poziom]) ekipa[x.id] = r.poziom;
    if (!guild.roles.cache.has(role[r.poziom]) || nowe.includes(x)) if (!nowe.some((y) => y !== x && y.id === role[r.poziom])) role[r.poziom] = x.id;
  }
  // kolejność jak w projekcie: pierwsza rola najwyżej, wszystkie pod rolą bota
  if (nowe.length > 1) await guild.roles.setPositions(nowe.map((x, i) => ({ role: x.id, position: Math.max(1, Math.min(me.roles.highest.position - 1, nowe.length) - i) }))).catch(() => {});
  await serwery.ustaw(guild, { role, ekipa });

  // ── kategorie i kanały ──
  const maWer = plan.kategorie.some((k) => k.kanaly.some((c) => c.funkcja === 'weryfikacja'));
  if (odNowa && maWer) await serwery.ustaw(guild, { 'moduly.weryfikacja': { wl: true, dane: { ...(g0.moduly?.weryfikacja?.dane || {}), ukryj: true } } });
  const g = await serwery.daj(guild);
  const spolecznosc = guild.features.includes(GuildFeature.Community);
  const mapa = odNowa ? {} : { ...g.kanaly };
  const kategorie = odNowa ? {} : { ...g.kategorie };
  const swoje = odNowa ? new Set() : new Set((await Budowa.find({ guildId: guild.id, cofnieta: { $ne: true } }).select('zrobione').lean()).flatMap((x) => x.zrobione.map((y) => y.id)));
  const znajdz = (nazwa, typ2, parent) => guild.channels.cache.find((c) => swoje.has(c.id) && c.type === typ2 && (parent === undefined || c.parentId === parent) && rdzen(c.name) === rdzen(nazwa));
  const razem = plan.kategorie.reduce((s, k) => s + k.kanaly.length, 0);
  let i = 0;
  for (const k of plan.kategorie) {
    const same = (l) => k.kanaly.every((c) => l.includes(c.dostep));
    const brakuje = k.kanaly.filter((c) => !(c.funkcja && kanaly.zyje(guild, mapa[c.funkcja])));
    i += k.kanaly.length - brakuje.length;
    if (!brakuje.length) continue; // wszystko z tej kategorii już stoi
    const kat = znajdz(k.nazwa, ChannelType.GuildCategory) || (await guild.channels.create({ name: n.kategoria(k.emoji, k.nazwa), type: ChannelType.GuildCategory, permissionOverwrites: kanaly.nadpisy(guild, g, same(['ekipa', 'admin', 'zarzad']) ? 'ekipa' : same(['klient']) ? 'klient' : 'wszyscy'), reason: 'Aurabot – projekt serwera' }).then(async (x) => (await zapisz('kanal', x.id), x)));
    const grupa = grupaKategorii(k);
    if (grupa && !kanaly.zyje(guild, kategorie[grupa])) kategorie[grupa] = kat.id;
    for (const c of brakuje) {
      i += 1;
      await postep(`Tworzę **kanały**: \`${i} z ${razem}\``);
      const typ3 = kanaly.TYPY[c.typ === 'ogloszenia' || c.typ === 'forum' ? (spolecznosc ? c.typ : 'tekst') : c.typ];
      let x = znajdz(c.nazwa, typ3, kat.id);
      if (!x) {
        x = await guild.channels.create({ name: c.typ === 'glos' ? n.glos(c.emoji, c.nazwa) : n.kanal(c.emoji, c.nazwa), type: typ3, parent: kat.id, topic: c.typ === 'glos' ? undefined : c.temat || undefined, permissionOverwrites: kanaly.nadpisy(guild, g, c.dostep), reason: 'Aurabot – projekt serwera' });
        await zapisz('kanal', x.id);
      }
      if (c.funkcja) mapa[c.funkcja] = x.id;
    }
  }
  await serwery.ustaw(guild, { kanaly: mapa, kategorie });
  if (odNowa) {
    await postep('Sprzątam **stare** __kanały__');
    // kanały bez kategorii na końcu; tych od „Społeczności” Discord nie pozwala usunąć, więc zostają
    for (const c of stare.sort((a, z) => (a.type === 4 ? 1 : 0) - (z.type === 4 ? 1 : 0))) await c.delete('Aurabot – serwer od nowa').catch(() => {});
    // stare panele zniknęły razem z kanałami; ustawienia zostają, więc każdą funkcję można włączyć z powrotem
    const moduly = Object.fromEntries(Object.entries(g.moduly || {}).map(([k, m]) => [k, k === 'ochrona' ? m : { ...m, wiadomosc: undefined, wl: k === 'weryfikacja' && maWer }]));
    await serwery.ustaw(guild, { moduly });
  }
  emotki.zapewnij(paleta(marka.kolor || plan.kolor)).then((ile) => ile && silnik.odswiezWszystkie(guild)).catch(() => {});
  return { budowa: budowa._id, zapisz };
}

// nieudana zmiana: jeśli nic po niej nie zostało, znika z listy do cofania
async function wycofaj(id, zawsze = false) {
  const d = await Budowa.findById(id).lean();
  if (d && (zawsze || !d.zrobione.length)) await Budowa.deleteOne({ _id: id });
}
const ostatnia = (guild) => Budowa.findOne({ guildId: guild.id, cofnieta: { $ne: true } }).sort({ data: -1 }).lean();
// cofa ostatnią zmianę: usuwa to, co wtedy powstało, wraca stare nazwy i ustawienia, a po „od nowa” odtwarza poprzedni serwer
async function cofnij(guild, budowa, { postep = async () => {} } = {}) {
  const r = await Budowa.updateOne({ _id: budowa._id, cofnieta: { $ne: true } }, { cofnieta: true });
  if (!r.modifiedCount) return null;
  let ile = 0;
  for (const z of budowa.zmienione) {
    await postep(`Wracają **stare** __nazwy__: \`${(ile += 1)} z ${budowa.zmienione.length}\``);
    await guild.channels.cache.get(z.id)?.setName(z.bylo, 'Aurabot – cofnięcie').catch(() => {});
  }
  const kopiaDok = budowa.kopiaId && (await Kopia.findById(budowa.kopiaId).lean());
  const teraz = await serwery.daj(guild);
  for (const [k, m] of Object.entries(teraz.moduly || {})) {
    const bylo = budowa.przed?.moduly?.[k];
    if (m?.wl && !bylo?.wl) await silnik.wylacz(guild, k).catch(() => {}); // tej funkcji wcześniej nie było
    else if (m?.wiadomosc && m.wiadomosc !== bylo?.wiadomosc) await kanaly.kanal(guild, teraz, k === 'panelbota' ? 'panel' : silnik.wg[k]?.kanal)?.messages.delete(m.wiadomosc).catch(() => {});
  }
  if (budowa.przed) await serwery.ustaw(guild, budowa.przed);
  if (kopiaDok) {
    await postep('Wracają **poprzednie** __kanały__');
    await kopia.wczytaj(guild, kopiaDok, { postep: (n, z) => postep(`Wracają **poprzednie** __kanały__: \`${n} z ${z}\``) });
  }
  const lista = [...budowa.zrobione].reverse();
  const kat = lista.filter((x) => guild.channels.cache.get(x.id)?.type === ChannelType.GuildCategory);
  for (const x of [...lista.filter((y) => !kat.includes(y)), ...kat]) {
    const cel = x.typ === 'rola' ? guild.roles.cache.get(x.id) : guild.channels.cache.get(x.id);
    if (!cel) continue;
    await postep(`Sprzątam: \`${(ile += 1)} z ${lista.length}\``);
    await cel.delete('Aurabot – cofnięcie').catch(() => {});
  }
  await postep('Wracają **poprzednie** __panele__');
  await silnik.napraw(guild);
  await silnik.odswiezWszystkie(guild);
  return { ile };
}
module.exports = { postaw, cofnij, wycofaj, ostatnia, nowaBudowa };
