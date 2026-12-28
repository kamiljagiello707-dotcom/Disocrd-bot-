// 🔮 Aurabot︲🎫 Tickety: menu z kategoriami → formularz → kanał z podsumowaniem. Zamyka tylko ekipa, klient dostaje transkrypt na PV.
const { ChannelType, PermissionFlagsBits: P, OverwriteType } = require('../lib.js');
const { Ticket, Zakup, Osoba } = require('../db/modele.js');
const S = require('../ai/schemat.js');
const kanaly = require('../kanaly.js');
const serwery = require('../serwery.js');
const dostep = require('../dostep.js');
const { log } = require('../log.js');
const { poKolei } = require('../kolejka.js');
const { czystyNick } = require('../style/symbole.js');
const { renderTranscript, fetchAllMessages } = require('../services/transkrypt.js');
const silnik = require('../moduly.js');

const MIN = 60e3;
const USTAW = { powiadomMin: 5, przypomnijH: 24, zamknijH: 48, naOsobe: 2 };
const KLIENT = P.ViewChannel | P.SendMessages | P.ReadMessageHistory | P.AttachFiles | P.EmbedLinks | P.AddReactions;
const otwarte = new Map(); // kanał → { userId, czeka } (żeby nie pytać bazy przy każdej wiadomości na serwerze)

const kat = (nazwa, ikona, opis, skrot, ...pytania) => ({ nazwa, ikona, opis, skrot, pytania: pytania.map(([p, np, dlugie]) => ({ p, np, dlugie: Boolean(dlugie) })) });
const WZORY = {
  zakup: kat('Chcę Coś Kupić', 'koszyk', 'Wybierz coś dla siebie', 'zakup', ['Co Chcesz Kupić?', 'np. nazwa z naszej oferty'], ['Jak Płacisz?', 'np. BLIK'], ['Coś Jeszcze? (Opcjonalnie)', 'np. na kiedy', true]),
  pomoc: kat('Potrzebuję Pomocy', 'pomoc', 'Masz pytanie? Wbijaj śmiało!', 'pomoc', ['W Czym Możemy Pomóc?', 'np. nie widzę kanałów', true]),
  reklamacja: kat('Coś Nie Działa', 'narzedzia', 'Naprawimy albo wymienimy', 'reklamacja', ['Co Nie Działa?', 'np. nazwa produktu'], ['Co Się Dzieje?', 'np. nie mogę się zalogować', true]),
  zgloszenie: kat('Zgłaszam Osobę', 'detektyw', 'Ktoś przesadza? Zajmiemy się tym', 'zgloszenie', ['Kogo Zgłaszasz?', 'np. nick albo ID'], ['Co Się Stało?', 'np. wyzwiska na czacie', true]),
  wspolpraca: kat('Chcę Współpracować', 'umowa', 'Masz pomysł na wspólną akcję?', 'wspolpraca', ['Co Proponujesz?', 'np. wspólny konkurs', true], ['Gdzie Działasz?', 'np. Discord, TikTok']),
  nagroda: kat('Odbieram Nagrodę', 'prezent', 'Konkurs wygrany? Zgarnij swoje!', 'nagroda', ['Jaka Jest Nagroda?', 'np. z konkursu'], ['Skąd Jest?', 'np. losowanie']),
  odwolanie: kat('Odwołuję Się', 'mlotek', 'Kara była niesłuszna? Pogadajmy', 'odwolanie', ['Za Co Była Kara?', 'np. przerwa za spam'], ['Czemu Mamy Ją Zdjąć?', 'np. to było nieporozumienie', true]),
  blad: kat('Błąd Na Serwerze', 'uwaga', 'Coś się psuje? Daj znać', 'blad', ['Gdzie Jest Błąd?', 'np. spawn'], ['Co Się Dzieje?', 'np. znikają itemki', true]),
  zlecenie: kat('Chcę Złożyć Zlecenie', 'rakieta', 'Opowiedz nam o swoim pomyśle', 'zlecenie', ['Co Robimy?', 'np. bot, strona albo grafika'], ['Opisz Swój Pomysł', 'np. co ma się tam znaleźć', true], ['Jaki Masz Budżet? (Opcjonalnie)', 'np. 200 PLN']),
};
const POD_TEMAT = { sklep: ['zakup', 'pomoc', 'reklamacja', 'wspolpraca', 'nagroda'], krypto: ['zakup', 'pomoc', 'zgloszenie', 'nagroda'], kod: ['zlecenie', 'pomoc', 'reklamacja', 'wspolpraca', 'nagroda'], grafika: ['zlecenie', 'pomoc', 'reklamacja', 'wspolpraca', 'nagroda'], minecraft: ['pomoc', 'blad', 'zgloszenie', 'odwolanie', 'nagroda'], roleplay: ['pomoc', 'zgloszenie', 'odwolanie', 'blad', 'nagroda'] };

const kto = (c, t) => `<@${t.userId}>`;
const zKanalu = (id) => Ticket.findOne({ channelId: id, status: 'otwarty' });
const zapamietaj = (t) => otwarte.set(t.channelId, { guildId: t.guildId, userId: t.userId });

// ───────────── otwieranie ─────────────
async function otworz(c, user, { typ, nazwaTypu, odpowiedzi = [], produkt, cena = 0, metoda }) {
  const { guild, g, ui } = c;
  const mam = (await Ticket.find({ guildId: guild.id, userId: user.id, status: 'otwarty' }).select('channelId').lean()).filter((t) => guild.channels.cache.has(t.channelId));
  if (mam.length >= USTAW.naOsobe) return { mam: mam[0] };
  const parent = await kanaly.kategoria(guild, 'tickety');
  const prawa = kanaly.nadpisy(guild, g, 'ekipa');
  prawa.push({ id: user.id, type: OverwriteType.Member, allow: KLIENT & guild.members.me.permissions.bitfield, deny: 0n });
  const pelna = guild.channels.cache.filter((x) => x.parentId === parent.id).size >= 50; // limit Discorda na kategorię
  const k = await guild.channels.create({ name: `${ui.n.st.kanal.replace('{e}', '🎫').replace('{n}', `${typ}-${czystyNick(user.username)}`)}`.slice(0, 100), type: ChannelType.GuildText, parent: pelna ? null : parent.id, permissionOverwrites: prawa, topic: `${nazwaTypu} • ${user.username} (${user.id})`, reason: 'Aurabot – ticket' });
  let t;
  try {
    t = await Ticket.create({ guildId: guild.id, channelId: k.id, kod: ui.losowyKod(10), userId: user.id, tag: user.username, typ, nazwaTypu, odpowiedzi, produkt, cena, metoda });
  } catch (err) {
    await k.delete().catch(() => {});
    throw err;
  }
  zapamietaj(t);
  const msg = await k.send(await podsumowanie(c, t, true));
  await msg.pin().catch(() => {});
  await Ticket.updateOne({ _id: t._id }, { podsumowanie: msg.id });
  setTimeout(() => sprawdzCzekanie(guild, t._id).catch(() => {}), USTAW.powiadomMin * MIN + 1000).unref?.();
  await log(guild, 'Ticket Otwarty', [ui.row('Osoba', `<@${user.id}> ${ui.code(user.username)}`), ui.row('Kategoria', ui.code(nazwaTypu)), ui.row('ID Ticketa', ui.code(t.kod))], { user, ikona: 'ticket' });
  return { t, k };
}
// pingujemy tych, co siedzą na ticketach (pomoc i moderacja), a zarząd dopiero, gdy nikogo niżej jeszcze nie ma
function pingi(c) {
  const role = kanaly.roleEkipy(c.guild, c.g);
  const zLudzmi = (l) => role.filter((id) => l.includes(c.g.ekipa[id]) && c.guild.roles.cache.get(id).members.size);
  for (const l of [['pomoc', 'mod'], ['admin'], ['zarzad']]) { const r = zLudzmi(l); if (r.length) return r.slice(-4); }
  return role.slice(-4);
}
async function podsumowanie(c, t, ping = false) {
  const { ui, guild } = c;
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const role = pingi(c);
  const osoba = [ui.sekcja(ui.e('osoba'), 'Informacje O Osobie:'), ui.row('Ping', kto(c, t)), ui.row('TAG', ui.code(t.tag)), ui.row('ID', ui.code(t.userId))].join('\n');
  const dane = [ui.sekcja(ui.e('info'), 'Informacje O Tickecie:'), ui.row('ID Ticketa', ui.code(t.kod)), ui.row('Kategoria Ticketa', ui.code(t.nazwaTypu)), ...t.odpowiedzi.filter((o) => o.v).map((o) => ui.row(o.p.replace(/\s*\(opcjonalnie\)/i, '').replace(/[?:]\s*$/, ''), ui.code(ui.tnij(o.v, 600)))), t.cena ? ui.row(t.zrealizowany ? 'Kwota' : 'Do Zapłaty', ui.code(ui.kwota(t.cena))) : null].filter(Boolean).join('\n');
  return ui.panel({
    title: 'Podsumowanie Ticketa', blocks: [user ? { text: osoba, thumbnail: user.displayAvatarURL({ size: 256 }) } : osoba, 'sep', dane],
    rows: ui.stack(ui.button('m:tickety:zamknij', 'Zamknij Ticketa', ui.e('nie')), ui.button('m:tickety:ustaw', 'Ustawienia Ticketa', ui.e('ustawienia')), ui.button('m:tickety:przejmij', t.przejal ? 'Odprzejmij Ticketa' : 'Przejmij Ticketa', ui.e(t.przejal ? 'otwarta' : 'klodka'))),
    banner: await ui.baner('Twój Ticket', 'ticket'), top: [...role.map((r) => `<@&${r}>`), kto(c, t)].join(' | '), mentions: ping ? { users: [t.userId], roles: role } : { parse: [] },
  });
}
async function odswiezPodsumowanie(c, t) {
  const k = c.guild.channels.cache.get(t.channelId);
  const msg = k && t.podsumowanie && (await k.messages.fetch(t.podsumowanie).catch(() => null));
  if (msg) await c.ui.edytuj(msg, await podsumowanie(c, t)).catch(() => {});
}

// ───────────── automaty: nikt nie odpisał, cisza, zamykanie ─────────────
const powiadomienie = (ui, poszlo) => ui.info([ui.quote('**Nikt** z naszej ekipy jeszcze Ci __nie odpisał__?', ui.e('dzwonek')), '', ui.cta('**Kliknij** przycisk **__poniżej__**, a **damy im znać**!')], { title: 'Powiadomienie', rows: ui.stack(ui.button('m:tickety:powiadom', poszlo ? 'Ekipa Powiadomiona' : 'Powiadom Ekipę', ui.e('dzwonek'), 'gray', poszlo)) });
async function sprawdzCzekanie(guild, id) {
  const t = await Ticket.findOne({ _id: id, status: 'otwarty', powiadomienie: null, zamyka: null, czeka: { $ne: null, $lte: new Date(Date.now() - USTAW.powiadomMin * MIN) } });
  const k = t && guild.channels.cache.get(t.channelId);
  if (!k) return;
  const r = await Ticket.updateOne({ _id: t._id, powiadomienie: null }, { powiadomienie: 'leci' });
  if (!r.modifiedCount) return;
  const { ui } = await serwery.ctx(guild);
  const msg = await k.send(powiadomienie(ui)).catch(() => null);
  await Ticket.updateOne({ _id: t._id }, { powiadomienie: msg?.id || null });
}
async function zaplanujZamkniecie(c, t, kogo, powod, sek = 5) {
  const zamyka = new Date(Date.now() + sek * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'otwarty', zamyka: null }, { zamyka, zamknal: kogo, powod });
  if (!r.modifiedCount) return false;
  const { ui } = c;
  await c.guild.channels.cache.get(t.channelId)?.send(ui.info([ui.quote(`**Zamykamy** ten ticket ${ui.ts(zamyka)}. Dzięki, że jesteś __z nami__!`, ui.e('klodka')), powod ? ui.row('Powód', ui.code(powod)) : null], { title: 'Zamykanie Ticketa' })).catch(() => {});
  setTimeout(() => zamknij(c.guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), sek * 1000).unref?.();
  return true;
}
async function zamknij(guild, id) {
  const t = await Ticket.findOneAndUpdate({ _id: id, status: 'otwarty' }, { status: 'zamkniety', koniec: new Date() }, { returnDocument: 'after' });
  if (!t) return;
  otwarte.delete(t.channelId);
  const c = await serwery.ctx(guild);
  const { ui } = c;
  const k = guild.channels.cache.get(t.channelId);
  let plik = null;
  if (k) {
    const w = await fetchAllMessages(k).catch(() => []);
    plik = { attachment: Buffer.from(await renderTranscript({ guild, channel: k, messages: w, t: t.toObject(), marka: { ...ui.marka, kolorNr: ui.kolor } }), 'utf8'), name: `transkrypt-${t.kod}.html` };
  }
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const karta = async (pv) => ui.panel({
    title: pv ? 'Ticket Zamknięty' : 'Transkrypt',
    blocks: [pv ? ui.quote(`**Hejka** ${kto(c, t)}! Twój ticket został **__zamknięty__**. Dzięki za __zaufanie__ i **do następnego razu**!`, ui.e('serce')) : null, pv ? 'sep' : null,
      [ui.sekcja(ui.e('info'), 'Informacje O Tickecie:'), ui.row('ID Ticketa', ui.code(t.kod)), pv ? null : ui.row('Osoba', `${kto(c, t)} ${ui.code(t.tag)}`), ui.row('Kategoria', ui.code(t.nazwaTypu)), t.przejal ? ui.row('Obsługa', `<@${t.przejal}>`) : null, pv || !t.zamknal ? null : ui.row('Zamyka', `<@${t.zamknal}>`), t.powod ? ui.row('Powód', ui.code(t.powod)) : null, ui.row('Czas Trwania', ui.code(ui.trwanie(t.koniec - t.data)))].filter(Boolean).join('\n'),
      ...(plik ? ['sep', { file: plik }] : [])].filter(Boolean),
    rows: pv && t.zrealizowany && serwery.dziala(c.g, 'opinie') && kanaly.kanal(guild, c.g, 'opinie') ? [ui.buttons(ui.linkButton(`https://discord.com/channels/${guild.id}/${c.g.kanaly.opinie}`, 'Wystaw Opinię', ui.e('gwiazda')))] : [],
  });
  const tr = kanaly.kanal(guild, c.g, 'transkrypty') || kanaly.kanal(guild, c.g, 'logi');
  await tr?.send(await karta(false)).catch(() => {});
  await user?.send(await karta(true)).catch(() => {}); // PV może mieć zamknięte
  await k?.delete('Aurabot – ticket zamknięty').catch(() => {});
}

async function zrealizuj(c, t, kogo, { produkt, cena, metoda }) {
  const { guild, g, ui } = c;
  const r = await Ticket.findOneAndUpdate({ _id: t._id, zrealizowany: null }, { zrealizowany: new Date(), produkt, cena, metoda, przejal: t.przejal || kogo }, { returnDocument: 'after' });
  if (!r) return false;
  const z = await Zakup.create({ guildId: guild.id, userId: t.userId, sprzedawca: r.przejal, produkt, cena, metoda, ticket: t.kod });
  await Osoba.updateOne({ guildId: guild.id, userId: t.userId }, { $inc: { wydane: cena } }, { upsert: true });
  const rola = kanaly.rola(guild, g, 'klient');
  const m = rola && (await guild.members.fetch(t.userId).catch(() => null));
  if (m && !m.roles.cache.has(rola)) await m.roles.add(rola, 'Aurabot – zakup').catch(() => {});
  await silnik.wg.legit?.nowy(c, z).catch((err) => console.error('⚠️ Legit check:', err.message));
  await odswiezPodsumowanie(c, r);
  await guild.channels.cache.get(t.channelId)?.send(ui.info([ui.quote(`${kto(c, t)}, Twoje zamówienie jest już **__zrealizowane__**. Dzięki za **zaufanie**!`, ui.e('serce')), '', ui.cta(serwery.dziala(g, 'opinie') && kanaly.kanal(guild, g, 'opinie') ? `**Daj znać** innym na <#${g.kanaly.opinie}>, jak __poszło__!` : '**Coś** nie gra? Napisz __tutaj__!')], { title: 'Zamówienie Zrealizowane', mentions: { users: [t.userId] } })).catch(() => {});
  return true;
}

const USTAWIENIA = [['cena', 'Ustaw Cenę', 'kasa', 'Kwota pojawi się w podsumowaniu'], ['gotowe', 'Zrealizowane', 'tak', 'Zamówienie zakończone'], ['wezwij', 'Wezwij Osobę', 'dzwonek', 'Ping i wiadomość na PV'], ['dodaj', 'Dodaj Osobę', 'plus', 'Ktoś jeszcze zobaczy ticket'], ['usun', 'Usuń Osobę', 'wyjscie', 'Odbierz dostęp do ticketa']];
const formularz = (ui, dane, i) => {
  const k = dane.kategorie[i];
  return ui.modal(`m:tickety:form:${i}`, k.nazwa, k.pytania.map((q, n) => ({ id: `p${n}`, label: q.p, placeholder: q.np, dlugie: q.dlugie, max: q.dlugie ? 1000 : 200, required: !/opcjonalnie/i.test(q.p) })));
};
const mam = (ui, x) => ui.notice(`Masz już **otwarty** ticket: <#${x.channelId}>. __Tam__ na Ciebie **czekamy**!`, 'err');

module.exports = {
  key: 'tickety', nazwa: 'Tickety', ikona: 'ticket', opis: 'Kategorie, formularze i transkrypty', dzial: 'pomoc', tytul: 'Stwórz Ticketa', menu: true, wymaga: ['otworz', 'form'], stale: true,
  gora: ['**Masz pytanie** albo __problem__? A może **potrzebujesz** czegoś od **__ekipy__**?', '**Coś** Ci __nie działa__? A może **chcesz** zgadać się z **__ekipą__**?'],
  dol: ['**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!', '**Wybierz** z listy **__poniżej__**, w czym możemy __pomóc__!'],
  pytanie: 'np. sklep z nitro: zakup, pomoc, wymiana gwarancyjna i współpraca',
  schemat: { kategorie: S.lista(S.obj({ nazwa: S.txt('np. Chcę Coś Kupić'), ikona: S.ikona(), opis: S.txt('3–6 słów'), skrot: S.txt('jedno słowo do nazwy kanału, bez polskich znaków, np. zakup'), pytania: S.lista(S.obj({ p: S.txt('pytanie w formularzu, do 40 znaków, Każde Słowo Wielką Literą'), np: S.txt('podpowiedź „np. …”'), dlugie: S.tak('true = dużo miejsca na odpowiedź') }), '1–4 pytania') }), '3–7 kategorii') },
  wskazowki: 'Kategorie mają wynikać z tego, po co ludzie piszą na TAKIM serwerze. Pytania tylko te, bez których ekipa nie ruszy. Nie pytasz o hasła, dane karty ani kody.',
  wzor: (c) => ({ kategorie: (POD_TEMAT[c.g.typ] || ['pomoc', 'zgloszenie', 'odwolanie', 'wspolpraca', 'nagroda']).map((k) => WZORY[k]) }),
  oczysc: (raw, c, z) => {
    const kategorie = S.porzadek(raw.kategorie, 15, (k) => ({
      nazwa: S.linia(k?.nazwa, 60), ikona: S.ikonka(k?.ikona, 'ticket'), opis: S.linia(k?.opis, 80), skrot: czystyNick(k?.skrot || String(k?.nazwa || '').split(' ').pop()).slice(0, 14) || 'ticket',
      pytania: S.porzadek(k?.pytania, 5, (q) => ({ p: S.linia(q?.p, 45), np: S.linia(q?.np, 90), dlugie: Boolean(q?.dlugie) }), 'p'),
    })).map((k) => ({ ...k, pytania: k.pytania.length ? k.pytania : [{ p: 'O Co Chodzi?', np: 'np. opisz to w kilku słowach', dlugie: true }] }));
    return { kategorie: kategorie.length ? kategorie : z.kategorie };
  },
  pola: (d) => [{ id: 'lista', label: 'Kategorie I Pytania', description: '# Kategoria | opis, a pod spodem pytania: Pytanie | np. podpowiedź', dlugie: true, max: 3500, value: silnik.doTekstu(d.kategorie.map((k) => ({ nazwa: k.nazwa, opis: k.opis, linie: k.pytania.map((q) => `${q.p} | ${q.np}`) }))) }],
  zPol: (get, d) => ({ kategorie: silnik.zTekstu(get('lista')).filter((x) => x.nazwa).map((x) => {
    const stara = d.kategorie.find((k) => k.nazwa === x.nazwa);
    return { nazwa: x.nazwa, opis: x.opis, ikona: stara?.ikona, skrot: stara?.skrot, pytania: x.linie.map(([p, np]) => ({ p, np: np || '', dlugie: stara?.pytania.find((q) => q.p === p)?.dlugie ?? /opisz|co si[eę]|dlaczego|czemu|pomóc/i.test(p) })) };
  }) }),
  srodek: () => [],
  rows: ({ ui }, d) => [ui.select('m:tickety:otworz', 'Wybierz Kategorię Ticketa!', d.kategorie.map((k, i) => ({ label: k.nazwa, value: i, description: k.opis, emoji: ui.e(k.ikona) })))],
  async wlacz(c, zapisz) { if (!kanaly.kanal(c.guild, c.g, 'transkrypty')) await kanaly.zapewnij(c.guild, 'transkrypty', zapisz); },

  otworz, zKanalu,
  // podgląd: co jest w formularzu wybranej kategorii
  proba: (i, { ui }, d) => { const k = d.kategorie[Number(i.values[0])]; return i.reply(ui.panel({ title: k.nazwa, ephemeral: true, footer: 'Podgląd', blocks: [ui.numery('Pytania W Formularzu', k.pytania.map((q) => `${q.p}${q.np ? ` - ${q.np}` : ''}`))] })); },
  async handle(i, c, { akcja, args, dane }) {
    const { ui, guild, g } = c;
    if (akcja === 'otworz') {
      const n = Number(i.values[0]);
      if (!dane.kategorie[n]) return i.reply(ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info'));
      return i.showModal(formularz(ui, dane, n));
    }
    if (akcja === 'form') {
      const k = dane.kategorie[Number(args[0])];
      if (!k) return i.reply(ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info'));
      await i.deferReply({ flags: 64 });
      const odpowiedzi = k.pytania.map((q, n) => ({ p: q.p, v: ui.wartosc(i, `p${n}`) }));
      const r = await poKolei(`ticket:${guild.id}:${i.user.id}`, () => otworz(c, i.user, { typ: k.skrot, nazwaTypu: k.nazwa, odpowiedzi }));
      return i.editReply(ui.forReply(r.mam ? mam(ui, r.mam) : ui.notice(`**Utworzono** ticket <#${r.k.id}>.`, 'ok', { title: 'Sukces' })));
    }
    const t = await zKanalu(i.channelId);
    if (!t) return i.reply(ui.notice('Ten ticket jest już **__zamknięty__**.', 'info'));
    if (akcja === 'powiadom') {
      if (i.user.id !== t.userId && !dostep.ekipa(i.member, g)) return i.reply(ui.notice('To przycisk **tylko dla __osoby z ticketa__**.', 'err'));
      await ui.aktualizuj(i, powiadomienie(ui, true));
      const role = pingi(c);
      const cel = t.przejal ? { users: [t.przejal] } : { roles: role };
      const tresc = t.przejal ? `<@${t.przejal}>` : role.map((r) => `<@&${r}>`).join(' ');
      if (tresc) await i.channel.send({ content: tresc, allowedMentions: cel }).then((m) => setTimeout(() => m.delete().catch(() => {}), 3000).unref?.()).catch(() => {});
      return i.followUp(ui.notice('**Ekipa** już o Tobie __wie__!', 'ok'));
    }
    if (!dostep.ekipa(i.member, g)) return i.reply(ui.notice(akcja === 'zamknij' ? 'Ticket zamyka **tylko __nasza ekipa__**.' : 'To jest **tylko dla __ekipy__**.', 'err'));
    if (akcja === 'zamknij') return i.showModal(ui.modal('m:tickety:zamknijform', 'Zamknij Ticketa', [{ id: 'powod', label: 'Powód (Opcjonalnie)', placeholder: 'np. sprawa załatwiona', required: false, max: 200 }]));
    if (akcja === 'zamknijform') {
      const ok = await zaplanujZamkniecie(c, t, i.user.id, ui.wartosc(i, 'powod'));
      return i.reply(ui.notice(ok ? '**Zamykam** ten __ticket__.' : 'Ten ticket **już się __zamyka__**.', ok ? 'ok' : 'info'));
    }
    if (akcja === 'przejmij') {
      const nowy = await Ticket.findOneAndUpdate({ _id: t._id, przejal: t.przejal || null }, { przejal: t.przejal ? null : i.user.id }, { returnDocument: 'after' });
      if (!nowy) return i.reply(ui.notice('**Ktoś** był __szybszy__!', 'info'));
      if (t.przejal && t.przejal !== i.user.id && !dostep.ekipa(i.member, g, 'admin')) { await Ticket.updateOne({ _id: t._id }, { przejal: t.przejal }); return i.reply(ui.notice(`Ten ticket prowadzi <@${t.przejal}>.`, 'err')); }
      await ui.aktualizuj(i, await podsumowanie(c, nowy));
      return i.followUp(ui.info([ui.quote(nowy.przejal ? `Ticket **przejęty** przez <@${nowy.przejal}>.` : 'Ten ticket jest znowu **__wolny__**.', ui.e(nowy.przejal ? 'klodka' : 'otwarta'))], { title: nowy.przejal ? 'Ticket Przejęty' : 'Ticket Wolny' }));
    }
    if (akcja === 'ustaw') return i.reply(ui.panel({ title: 'Ustawienia Ticketa', blocks: [ui.cta('**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!')], rows: [ui.select('m:tickety:ustawmenu', 'Wybierz, Co Chcesz Zrobić!', USTAWIENIA.filter(([k]) => k !== 'gotowe' || !t.zrealizowany).map(([value, label, ik, description]) => ({ value, label, description, emoji: ui.e(ik) })))], ephemeral: true }));
    if (akcja === 'ustawmenu') {
      const v = i.values[0];
      if (v === 'cena') return i.showModal(ui.modal('m:tickety:cena', 'Ustaw Cenę', [{ id: 'cena', label: 'Cena W PLN', placeholder: 'np. 50.00', max: 12, value: t.cena ? (t.cena / 100).toFixed(2) : '' }]));
      if (v === 'gotowe') return i.showModal(ui.modal('m:tickety:gotowe', 'Zrealizowane', [{ id: 'produkt', label: 'Co Kupiono?', max: 80, value: t.produkt || t.odpowiedzi[0]?.v?.slice(0, 80) || '' }, { id: 'cena', label: 'Kwota W PLN', placeholder: 'np. 50.00', max: 12, value: t.cena ? (t.cena / 100).toFixed(2) : '' }, { id: 'metoda', label: 'Metoda Płatności', placeholder: 'np. BLIK', max: 30, value: t.metoda || '' }]));
      if (v === 'dodaj' || v === 'usun') return i.showModal(ui.modal(`m:tickety:osoba:${v}`, v === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'osoba', label: 'Kto?', typ: 'osoba' }]));
      await i.deferUpdate();
      await i.channel.send(ui.info([ui.quote(`**Halo** <@${t.userId}>, jesteś tam? Czekamy na Twoją __odpowiedź__!`, ui.e('dzwonek'))], { title: 'Wezwanie', mentions: { users: [t.userId] } }));
      const u = await guild.client.users.fetch(t.userId).catch(() => null);
      const pv = await u?.send(ui.panel({ title: 'Czekamy Na Ciebie', blocks: [ui.quote('**Czekamy** na Ciebie na __tickecie__!', ui.e('dzwonek'))], rows: [ui.buttons(ui.linkButton(i.channel.url, 'Przejdź Do Ticketa', ui.e('link')))] })).catch(() => null);
      return i.followUp(ui.notice(pv ? '**Wezwanie** poszło na ticket i na __PV__.' : '**Wezwanie** poszło na ticket. __PV__ ta osoba ma zamknięte.', 'ok'));
    }
    if (akcja === 'cena') {
      const gr = ui.grosze(ui.wartosc(i, 'cena'));
      if (gr === null) return i.reply(ui.notice('Wpisz **kwotę** jako liczbę, np. __50.00__.', 'err'));
      const nowy = await Ticket.findByIdAndUpdate(t._id, { cena: gr }, { returnDocument: 'after' });
      await odswiezPodsumowanie(c, nowy);
      return i.reply(ui.info([ui.row('Do Zapłaty', ui.code(ui.kwota(gr)))], { title: 'Cena Ustalona' }));
    }
    if (akcja === 'gotowe') {
      const gr = ui.grosze(ui.wartosc(i, 'cena') || '0');
      if (gr === null) return i.reply(ui.notice('Wpisz **kwotę** jako liczbę, np. __50.00__.', 'err'));
      await i.deferReply({ flags: 64 });
      const ok = await zrealizuj(c, t, i.user.id, { produkt: S.linia(ui.wartosc(i, 'produkt'), 80) || t.nazwaTypu, cena: gr, metoda: S.linia(ui.wartosc(i, 'metoda'), 30) });
      return i.editReply(ui.forReply(ui.notice(ok ? '**Zapisane!** Ticket możesz już __zamknąć__.' : 'To zamówienie jest już **__zrealizowane__**.', ok ? 'ok' : 'info')));
    }
    if (akcja === 'osoba') {
      const id = ui.osobaZ(i, 'osoba');
      if (!id || id === t.userId) return i.reply(ui.notice('Tej osoby **nie da się** __zmienić__.', 'err'));
      const dodaj = args[0] === 'dodaj';
      if (dodaj) await i.channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
      else await i.channel.permissionOverwrites.delete(id).catch(() => {});
      await Ticket.updateOne({ _id: t._id }, dodaj ? { $addToSet: { osoby: id } } : { $pull: { osoby: id } });
      return i.reply(ui.info([ui.quote(dodaj ? `<@${id}> **dołącza** do tego __ticketa__.` : `<@${id}> **znika** z tego __ticketa__.`, ui.e(dodaj ? 'plus' : 'wyjscie'))], { title: dodaj ? 'Nowa Osoba' : 'Osoba Usunięta', mentions: dodaj ? { users: [id] } : undefined }));
    }
    return null;
  },
  async onStart() { for (const t of await Ticket.find({ status: 'otwarty' }).select('channelId guildId userId').lean()) zapamietaj(t); },
  events: {
    async messageCreate(c, msg) {
      const o = otwarte.get(msg.channelId);
      if (!o || msg.author.bot) return;
      const klient = msg.author.id === o.userId || !dostep.ekipa(msg.member, c.g);
      if (klient) {
        await Ticket.updateOne({ channelId: msg.channelId, czeka: null }, { czeka: new Date() });
        await Ticket.updateOne({ channelId: msg.channelId }, { ostatnia: new Date(), przypomniane: null });
        return;
      }
      const t = await Ticket.findOneAndUpdate({ channelId: msg.channelId, status: 'otwarty' }, { czeka: null, powiadomienie: null, ostatnia: new Date(), przypomniane: null }, { returnDocument: 'before' });
      if (t?.powiadomienie && t.powiadomienie !== 'leci') await msg.channel.messages.delete(t.powiadomienie).catch(() => {});
    },
    async channelDelete(c, k) {
      if (!otwarte.delete(k.id)) return;
      await Ticket.updateOne({ channelId: k.id, status: 'otwarty', zamyka: null }, { status: 'zamkniety', koniec: new Date(), powod: 'Kanał usunięty' });
    },
  },
  async tick(c) {
    const { guild, ui } = c;
    const teraz = Date.now();
    if (![...otwarte.values()].some((o) => o.guildId === guild.id)) return;
    for (const t of await Ticket.find({ guildId: guild.id, status: 'otwarty' })) {
      const k = guild.channels.cache.get(t.channelId);
      if (!k) { await Ticket.updateOne({ _id: t._id }, { status: 'zamkniety', koniec: new Date(), powod: 'Kanał usunięty' }); otwarte.delete(t.channelId); continue; }
      if (t.zamyka) { if (t.zamyka <= teraz) await zamknij(guild, t._id); continue; } // restart w trakcie odliczania
      if (t.czeka) { await sprawdzCzekanie(guild, t._id); continue; } // piłka po stronie ekipy – niczego nie zamykamy
      const cisza = teraz - t.ostatnia;
      if (cisza > USTAW.zamknijH * 60 * MIN) await zaplanujZamkniecie(c, t, null, 'Brak odpowiedzi');
      else if (cisza > USTAW.przypomnijH * 60 * MIN && !t.przypomniane) {
        await Ticket.updateOne({ _id: t._id }, { przypomniane: new Date() });
        await k.send(ui.info([ui.quote(`**Halo** <@${t.userId}>, jesteś tam? Ticket zamknie się __sam__ ${ui.ts(+t.ostatnia + USTAW.zamknijH * 60 * MIN)}.`, ui.e('zegar')), '', ui.cta('**Odpisz**, żeby został __otwarty__!')], { title: 'Przypomnienie', mentions: { users: [t.userId] } })).catch(() => {});
      }
    }
  },
  mamJuz: mam,
};
