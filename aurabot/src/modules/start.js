// 🔮 Aurabot︲🚪 start: weryfikacja, powitania, regulamin, FAQ, role do wyboru
const { PermissionFlagsBits: P } = require('../lib.js');
const S = require('../ai/schemat.js');
const M = require('../ai/motywy.js');
const kanaly = require('../kanaly.js');
const serwery = require('../serwery.js');
const { log } = require('../log.js');
const { sen } = require('../kolejka.js');
const { hexNaLiczbe } = require('../grafika/kolory.js');
const silnik = require('../moduly.js');
const stare = (ui) => ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info');

async function rolaCzlonka(c, zapisz) {
  const jest = kanaly.rola(c.guild, c.g, 'czlonek');
  if (jest) return jest;
  const r = await c.guild.roles.create({ name: c.ui.n.rola('✨', 'Społeczność'), colors: { primaryColor: 0x94a3b8 }, permissions: 0n, reason: 'Aurabot – weryfikacja' });
  await serwery.ustaw(c.guild, { 'role.czlonek': r.id });
  await zapisz?.('rola', r.id);
  return r.id;
}

// ───────────── ✅ WERYFIKACJA ─────────────
const kody = new Map(); // osoba → kod z okienka
const weryfikacja = {
  key: 'weryfikacja', nazwa: 'Weryfikacja', ikona: 'weryfikacja', opis: 'Rola po kliknięciu, ukryte kanały', dzial: 'ludzie', tytul: 'Weryfikacja',
  gora: ['**Fajnie**, że __jesteś__! Do reszty **serwera** został Ci tylko **__jeden krok__**!'], dol: ['**Kliknij** przycisk **__poniżej__** i wbijaj do __środka__!'],
  pytanie: 'np. serwer minecraft, klimat kopalni',
  wzor: () => ({ kod: false, ukryj: false }), oczysc: (raw) => ({ kod: Boolean(raw.kod), ukryj: Boolean(raw.ukryj) }),
  pola: (d) => [
    { id: 'tryb', label: 'Jak Się Weryfikują?', opcje: [{ label: 'Jedno kliknięcie', value: 'klik', default: !d.kod }, { label: 'Przepisanie kodu', value: 'kod', description: 'Lepsze na konta-boty', default: d.kod }] },
    { id: 'ukryj', label: 'Kanały Przed Weryfikacją', opcje: [{ label: 'Widoczne', value: 'nie', default: !d.ukryj }, { label: 'Ukryte', value: 'tak', description: 'Obecne osoby dostaną rolę same', default: d.ukryj }] },
  ],
  zPol: (get) => ({ kod: get('tryb') === 'kod', ukryj: get('ukryj') === 'tak' }),
  przygotuj: async (c, d, zapisz) => { await rolaCzlonka(c, zapisz); return d; },
  rows: ({ ui }) => [ui.buttons(ui.button('m:weryfikacja:start', 'Kliknij, aby się zweryfikować!', ui.e('weryfikacja'), 'green'))],
  // ukrywanie: najpierw obecne osoby dostają rolę, dopiero potem znikają kanały (nikt nie zostaje za drzwiami)
  async wlacz(c) { schowaj(c, c.g.moduly.weryfikacja.dane.ukryj).catch((err) => console.error('⚠️ Weryfikacja:', err.message)); },
  async wylacz(c) { schowaj(c, false).catch(() => {}); },
  async handle(i, c, { akcja, dane }) {
    const { ui, guild } = c;
    const rola = await rolaCzlonka(c);
    if (i.member.roles.cache.has(rola)) return i.reply(ui.notice('**Masz** już wszystko __odblokowane__!', 'info'));
    if (akcja === 'start' && dane.kod) {
      const kod = String(Math.floor(10000 + Math.random() * 90000));
      kody.set(`${guild.id}:${i.user.id}`, kod);
      return i.showModal(ui.modal('m:weryfikacja:kod', 'Weryfikacja', [{ id: 'kod', label: `Przepisz Kod: ${kod}`, placeholder: 'np. 12345', max: 5, min: 5 }]));
    }
    if (akcja === 'kod' && kody.get(`${guild.id}:${i.user.id}`) !== ui.wartosc(i, 'kod')) return i.reply(ui.notice('**Kod** się nie __zgadza__. Spróbuj **jeszcze raz**!', 'err'));
    kody.delete(`${guild.id}:${i.user.id}`);
    await i.deferReply({ flags: 64 });
    const ok = await i.member.roles.add(rola, 'Aurabot – weryfikacja').then(() => true, () => false);
    if (ok) await log(guild, 'Weryfikacja', [ui.row('Osoba', `<@${i.user.id}> ${ui.code(i.user.username)}`), ui.row('Konto Z', ui.ts(i.user.createdAt))], { user: i.user, ikona: 'weryfikacja' });
    return i.editReply(ui.forReply(ok ? ui.notice('**Gotowe!** Widzisz już wszystkie __kanały__.', 'ok') : ui.notice('**Nie mogę** nadać Ci __roli__. Daj znać **ekipie**!', 'err')));
  },
};
async function schowaj(c, on) {
  const { guild } = c;
  const g = await serwery.daj(guild);
  const rola = kanaly.rola(guild, g, 'czlonek');
  const wer = kanaly.kanal(guild, g, 'weryfikacja');
  const ukryte = g.moduly.weryfikacja?.ukryte || [];
  if (!rola) return;
  if (on) {
    const osoby = await guild.members.fetch().catch(() => guild.members.cache);
    for (const m of osoby.values()) if (!m.user.bot && !m.roles.cache.has(rola)) await m.roles.add(rola, 'Aurabot – weryfikacja').catch(() => {});
    const nowe = [...ukryte];
    for (const k of guild.channels.cache.values()) {
      if (k.isThread?.() || k.id === wer?.id || !k.permissionsFor(guild.id)?.has(P.ViewChannel)) continue;
      await k.permissionOverwrites.edit(guild.id, { ViewChannel: false }, { reason: 'Aurabot – weryfikacja' }).catch(() => {});
      await k.permissionOverwrites.edit(rola, { ViewChannel: true }).catch(() => {});
      await k.permissionOverwrites.edit(guild.members.me.id, { ViewChannel: true }, { type: 1 }).catch(() => {});
      nowe.push(k.id);
      await sen(200);
    }
    // sam kanał weryfikacji widać z zewnątrz, nawet gdy jego kategoria jest ukryta
    await wer?.permissionOverwrites.edit(guild.id, { ViewChannel: true, SendMessages: false }).catch(() => {});
    await wer?.permissionOverwrites.edit(rola, { ViewChannel: false }).catch(() => {});
    await serwery.ustaw(guild, { 'moduly.weryfikacja.ukryte': [...new Set(nowe)] });
  } else if (ukryte.length) {
    for (const id of ukryte) {
      const k = guild.channels.cache.get(id);
      await k?.permissionOverwrites.edit(guild.id, { ViewChannel: null }).catch(() => {});
      await sen(200);
    }
    await wer?.permissionOverwrites.edit(rola, { ViewChannel: null }).catch(() => {});
    await serwery.ustaw(guild, { 'moduly.weryfikacja.ukryte': [] });
  }
}

// ───────────── 👋 POWITANIA ─────────────
const powitania = {
  key: 'powitania', nazwa: 'Powitania', ikona: 'serce', opis: 'Wejścia, wyjścia i boosty', dzial: 'ludzie', tytul: 'Witamy', bezPanelu: true, przykladowy: true,
  pytanie: 'np. luźne powitanie na serwerze anime',
  schemat: { powitanie: S.txt('1 zdanie powitania z {osoba} w środku, np. „**Siemka {osoba}**! Fajnie, że **wpadasz** do __naszego sadu__!”'), zacheta: S.txt('1 zdanie: co warto zrobić na start, bez nazw kanałów'), boost: S.txt('1 zdanie podziękowania za boost z {osoba}') },
  wskazowki: 'Bez „witamy na naszym serwerze”. {osoba} bot podmieni na wzmiankę.',
  wzor: (c) => ({ powitanie: M.cos(['**Siemka {osoba}**! Fajnie, że **wpadasz** właśnie do __nas__!'], 0), zacheta: { sklep: '**Rozejrzyj się** po ofercie - __dobre rzeczy__ już na Ciebie **czekają**!', minecraft: '**Bierz** kilof i __wbijaj__ na **serwer**!', gaming: '**Łap** role i szukaj __składu__ do **gierki**!' }[c.g.typ] || '**Rozgość się** i napisz coś na __czacie__!', boost: '**Dzięki {osoba}** za __boosta__! Z Tobą **rośniemy** jeszcze __szybciej__!', wyjscia: true }),
  oczysc: (raw, c, z) => {
    const t = (v, zapas, musi) => { const x = S.tekst(v, 220); return x && (!musi || x.includes('{osoba}')) ? x : zapas; };
    return { powitanie: t(raw.powitanie, z.powitanie, true), zacheta: t(raw.zacheta, z.zacheta), boost: t(raw.boost, z.boost, true), wyjscia: raw.wyjscia !== false };
  },
  pola: (d) => [{ id: 'powitanie', label: 'Powitanie', description: '{osoba} = wzmianka', dlugie: true, max: 220, value: d.powitanie }, { id: 'zacheta', label: 'Zachęta (Szara Linia)', dlugie: true, max: 220, value: d.zacheta }, { id: 'boost', label: 'Podziękowanie Za Boost', dlugie: true, max: 220, value: d.boost }, { id: 'wyjscia', label: 'Pokazywać Wyjścia?', opcje: [{ label: 'Tak', value: 'tak', default: d.wyjscia }, { label: 'Nie', value: 'nie', default: !d.wyjscia }] }],
  zPol: (get) => ({ powitanie: get('powitanie'), zacheta: get('zacheta'), boost: get('boost'), wyjscia: get('wyjscia') !== 'nie' }),
  // karta powitalna (w podglądzie pokazujemy ją na osobie, która klika)
  async panel(c, d, stan, m) {
    const { ui, guild, g } = c;
    const osoba = m || c.osoba || guild.members.me;
    const reg = kanaly.kanal(guild, g, 'regulamin');
    return ui.panel({ title: 'Witamy', blocks: [{ text: [ui.quote(ui.fill(d.powitanie, { osoba: `<@${osoba.id}>` }), ui.e('serce')), '', ui.cta(d.zacheta)].join('\n'), thumbnail: osoba.displayAvatarURL({ size: 256 }) }], rows: [ui.buttons(reg && ui.linkButton(reg.url, 'Regulamin', ui.e('regulamin')), ui.button('x:nr', `Osoba nr ${guild.memberCount}`, ui.e('osoby'), 'gray', true))], banner: await ui.baner('Witamy', 'serce'), mentions: { users: [osoba.id] } });
  },
  events: {
    async guildMemberAdd(c, m) {
      const k = kanaly.kanal(c.guild, c.g, 'powitania');
      if (m.user.bot) return;
      // bez weryfikacji rolę członka dostaje się od razu
      if (!serwery.dziala(c.g, 'weryfikacja') && kanaly.rola(c.guild, c.g, 'czlonek')) await m.roles.add(c.g.role.czlonek).catch(() => {});
      await k?.send(await powitania.panel(c, c.g.moduly.powitania.dane, null, m));
    },
    async guildMemberRemove(c, m) {
      if (m.user.bot || !c.g.moduly.powitania.dane.wyjscia) return;
      const { ui } = c;
      await kanaly.kanal(c.guild, c.g, 'powitania')?.send(ui.panel({ title: 'Do Zobaczenia', blocks: [ui.quote(`**${ui.clean(m.user.username)}** już z nami __nie ma__. Zostaje nas **${c.guild.memberCount}**!`, ui.e('wyjscie'))] }));
    },
    async guildMemberUpdate(c, przed, po) {
      if (przed.partial || przed.premiumSince || !po.premiumSince) return;
      const { ui } = c;
      await kanaly.kanal(c.guild, c.g, 'powitania')?.send(ui.panel({ title: 'Nowy Boost', blocks: [{ text: ui.quote(ui.fill(c.g.moduly.powitania.dane.boost, { osoba: `<@${po.id}>` }), ui.e('rakieta')), thumbnail: po.displayAvatarURL({ size: 256 }) }], rows: [ui.buttons(ui.button('x:boost', `Boosty: ${c.guild.premiumSubscriptionCount || 1}`, ui.e('rakieta'), 'gray', true))], mentions: { users: [po.id] } }));
    },
  },
};

// ───────────── 📜 REGULAMIN ─────────────
const REG = { nazwa: 'Regulamin Ogólny', ikona: 'regulamin', opis: 'Zasady na całym serwerze', punkty: ['Szanuj **innych** - bez wyzwisk i prowokacji.', 'Bez **spamu**, floodu i masowych pingów.', 'Reklama na kanałach i PV = __ban__.', 'Nie podszywasz się pod **ekipę**.', 'Treści 18+ i nielegalne = __ban__.', 'Trzymaj się **tematu** kanału.', 'Problem? Załatwiamy go na __tickecie__.', 'Ostatnie słowo należy do **ekipy**.'] };
const REG_DODATKI = {
  sklep: { nazwa: 'Regulamin Zakupów', ikona: 'koszyk', opis: 'Płatność, odbiór i reklamacje', punkty: ['Zakupy tylko przez **ticket**.', 'Najpierw **wpłata**, potem produkt.', 'Cofnięta wpłata = __blacklista__.', 'Sprawdź produkt od razu po **odbiorze**.', 'Reklamacje zgłaszasz na __tickecie__.', 'Nie udostępniasz produktu __innym__.'] },
  minecraft: { nazwa: 'Regulamin Serwera MC', ikona: 'miecz', opis: 'Zasady w grze', punkty: ['Cheaty i makra = __ban__.', 'Wykorzystywanie bugów = __ban__.', 'Bez handlu za **prawdziwą kasę** poza sklepem.', 'Multikonta zgłaszasz **ekipie**.', 'Nick i skin bez __obrażania__.'] },
  gaming: { nazwa: 'Zasady Gierek', ikona: 'pad', opis: 'Składy, lobby i turnieje', punkty: ['Grasz **fair** - bez cheatów.', 'Umówione lobby = przychodzisz __na czas__.', 'Przegrana to nie powód do **wyzwisk**.', 'Smurfowanie tylko w __customach__.'] },
  roleplay: { nazwa: 'Regulamin RP', ikona: 'dom', opis: 'Zasady odgrywania postaci', punkty: ['Bez **RDM** i **VDM**.', 'Wiedzę z OOC zostawiasz __poza grą__.', 'Bez **powergamingu**.', 'Akcję kończysz, zanim zgłosisz __błąd__.'] },
};
const regulamin = {
  key: 'regulamin', podglad: 'pokaz', nazwa: 'Regulamin', ikona: 'regulamin', opis: 'Zasady w działach, krótko i jasno', dzial: 'ludzie', tytul: 'Regulamin', menu: true,
  gora: ['**Zanim** się __rozgościsz__, rzuć okiem na **zasady** - to __minutka__, a oszczędza **nerwów**!'], dol: ['**Wybierz** regulamin z listy **__poniżej__**!'],
  pytanie: 'np. ogólny + zakupy, zakaz handlu na czacie, zwroty do 24 h',
  schemat: { dzialy: S.lista(S.obj({ nazwa: S.txt('np. Regulamin Ogólny'), ikona: S.ikona(), opis: S.txt('3–5 słów'), punkty: S.lista(S.txt('3–9 słów, jedno **pogrubienie** albo __podkreślenie__')) })) },
  wskazowki: '1–4 działy po 5–12 punktów. Pierwszy to zasady ogólne, następne pod temat serwera. Punkty krótkie i konkretne.',
  wzor: (c) => ({ dzialy: [REG, REG_DODATKI[{ kod: 'sklep', grafika: 'sklep', krypto: 'sklep' }[c.g.typ] || c.g.typ]].filter(Boolean) }),
  oczysc: (raw, c, z) => { const d = S.porzadek(raw.dzialy, 10, (x) => ({ nazwa: S.linia(x?.nazwa, 60), ikona: S.ikonka(x?.ikona, 'regulamin'), opis: S.linia(x?.opis, 80), punkty: (Array.isArray(x?.punkty) ? x.punkty : []).map((p) => S.tekst(p, 160).replace(/\n/g, ' ')).filter(Boolean).slice(0, 25) })).filter((x) => x.punkty.length); return { dzialy: d.length ? d : z.dzialy }; },
  pola: (d) => [{ id: 'lista', label: 'Działy I Punkty', description: '# Dział | opis, a pod spodem punkty (każdy w nowej linii)', dlugie: true, max: 4000, value: silnik.doTekstu(d.dzialy.map((x) => ({ nazwa: x.nazwa, opis: x.opis, linie: x.punkty }))) }],
  zPol: (get, d) => ({ dzialy: silnik.zTekstu(get('lista')).map((x) => ({ nazwa: x.nazwa || 'Regulamin', opis: x.opis, ikona: d.dzialy.find((y) => y.nazwa === x.nazwa)?.ikona, punkty: x.linie.map((l) => l.join(' | ')) })) }),
  rows: ({ ui }, d) => [ui.select('m:regulamin:pokaz', 'Wybierz Regulamin Z Listy!', d.dzialy.map((x, i) => ({ label: x.nazwa, value: i, description: x.opis, emoji: ui.e(x.ikona) })))],
  async handle(i, c, { dane }) {
    const { ui } = c;
    const d = dane.dzialy[Number(i.values[0])];
    return i.reply(d ? ui.panel({ title: d.nazwa, ephemeral: true, footer: 'Regulamin', blocks: [d.punkty.map((p, n) => `> **${n + 1}.** ${p}`).join('\n')] }) : stare(ui));
  },
};

// ───────────── ❓ FAQ ─────────────
const faq = {
  key: 'faq', podglad: 'pokaz', nazwa: 'FAQ', ikona: 'pytajnik', opis: 'Gotowe odpowiedzi na pytania', dzial: 'pomoc', tytul: 'FAQ', menu: true,
  gora: ['**Coś** Cię __zastanawia__? Spokojnie, na **najczęstsze pytania** mamy już __gotowe odpowiedzi__!'], dol: ['**Wybierz** pytanie z listy **__poniżej__**!'],
  pytanie: 'np. jak kupić, ile czekam na zamówienie, jak dostać rangę',
  schemat: { pytania: S.lista(S.obj({ pytanie: S.txt('do 60 znaków, np. „Jak Coś Kupić?”'), odpowiedz: S.txt('1–2 krótkie zdania') })) },
  wskazowki: '5–10 pytań, które na takim serwerze padają najczęściej. Nie wymyślasz faktów (IP, cen, godzin) – gdy ich nie znasz, odsyłasz na ticket.',
  wzor: (c) => ({ pytania: [
    ...(['sklep', 'kod', 'grafika', 'krypto'].includes(c.g.typ) ? [{ pytanie: 'Jak Złożyć Zamówienie?', odpowiedz: '**Otwórz** ticket i napisz, czego __potrzebujesz__. Resztę **ogarniemy** razem!' }, { pytanie: 'Czy Warto Wam Zaufać?', odpowiedz: '**Zerknij** na nasze __opinie__ i legit checki - pisali je **prawdziwi** klienci.' }] : []),
    ...(c.g.typ === 'minecraft' ? [{ pytanie: 'Jak Dołączyć Na Serwer?', odpowiedz: '**Adres** serwera znajdziesz na kanale z __informacjami__.' }] : []),
    { pytanie: 'Jak Skontaktować Się Z Ekipą?', odpowiedz: '**Otwórz** ticket i wybierz kategorię. Ktoś z __ekipy__ zaraz się **odezwie**!' }, { pytanie: 'Jak Dostać Rangę?', odpowiedz: '**Część** ról bierzesz na kanale z __rolami__, a resztę zdobywasz **aktywnością**.' }, { pytanie: 'Jak Dołączyć Do Ekipy?', odpowiedz: '**Zajrzyj** na kanał z __rekrutacją__ i wyślij **podanie**.' }, { pytanie: 'Mam Karę, Co Teraz?', odpowiedz: '**Otwórz** ticket i opisz, co się __stało__. Sprawdzimy to **na spokojnie**.' }] }),
  oczysc: (raw, c, z) => { const p = S.porzadek(raw.pytania, 25, (x) => ({ pytanie: S.linia(x?.pytanie, 100), odpowiedz: S.tekst(x?.odpowiedz, 900) }), 'pytanie').filter((x) => x.odpowiedz); return { pytania: p.length ? p : z.pytania }; },
  pola: (d) => [{ id: 'lista', label: 'Pytania I Odpowiedzi', description: 'Jedno w linii: Pytanie | odpowiedź', dlugie: true, max: 4000, value: d.pytania.map((p) => `${p.pytanie} | ${p.odpowiedz.replace(/\n/g, ' ')}`).join('\n') }],
  zPol: (get) => ({ pytania: (silnik.zTekstu(get('lista'))[0]?.linie || []).map(([pytanie, ...o]) => ({ pytanie, odpowiedz: o.join(' | ') })) }),
  rows: ({ ui }, d) => [ui.select('m:faq:pokaz', 'Wybierz Swoje Pytanie!', d.pytania.map((p, i) => ({ label: p.pytanie, value: i })))],
  async handle(i, c, { dane }) {
    const { ui, guild, g } = c;
    const p = dane.pytania[Number(i.values[0])];
    const t = serwery.dziala(g, 'tickety') && kanaly.kanal(guild, g, 'tickety');
    return i.reply(p ? ui.panel({ title: 'FAQ', ephemeral: true, blocks: [`> ${ui.S(ui.e('pytajnik'))}**${p.pytanie}**`, ui.quote(p.odpowiedz)], rows: t ? [ui.buttons(ui.linkButton(t.url, 'Mam Inne Pytanie', ui.e('ticket')))] : [] }) : stare(ui));
  },
};

// ───────────── 🔔 ROLE DO WYBORU ─────────────
const ROLE = { gaming: [['Fortnite', '🎯'], ['CS2', '🔫'], ['Minecraft', '⛏️'], ['Valorant', '⚔️'], ['Ogłoszenia', '📢'], ['Konkursy', '🎉']], sklep: [['Promocje', '🏷️'], ['Nowości', '📦'], ['Konkursy', '🎉'], ['Ogłoszenia', '📢']], minecraft: [['Zmiany Na Serwerze', '📰'], ['Eventy', '🎉'], ['Konkursy', '🎁'], ['Ogłoszenia', '📢']], streamer: [['Live', '🔴'], ['Nowy Film', '🎬'], ['Konkursy', '🎉'], ['Ogłoszenia', '📢']] };
const role = {
  key: 'role', nazwa: 'Role Do Wyboru', ikona: 'dzwonek', opis: 'Pingi i role brane z menu', dzial: 'ludzie', tytul: 'Wybierz Role', menu: true,
  gora: ['**Nie chcesz** przegapić __nowości__? A może **chcesz** pokazać innym, co **__lubisz__**?'], dol: ['**Wybierz** swoje role z listy **__poniżej__**!'],
  pytanie: 'np. pingi: promocje, konkursy, ogłoszenia + role: PC, konsola, telefon',
  schemat: { role: S.lista(S.obj({ nazwa: S.txt('1–3 słowa'), emoji: S.txt('jedna emotka'), opis: S.txt('3–6 słów, co daje ta rola') })) },
  wskazowki: '4–12 ról: powiadomienia (promocje, konkursy, nowości) i zainteresowania pod temat serwera. Nigdy role ekipy.',
  wzor: (c) => ({ role: (ROLE[{ kod: 'sklep', grafika: 'sklep', krypto: 'sklep' }[c.g.typ] || c.g.typ] || [['Ogłoszenia', '📢'], ['Konkursy', '🎉'], ['Wydarzenia', '📅'], ['Rozmowy', '💬']]).map(([nazwa, emoji]) => ({ nazwa, emoji, opis: 'Nic Cię nie ominie' })) }),
  oczysc: (raw, c, z) => { const r = S.porzadek(raw.role, 25, (x) => ({ nazwa: S.linia(x?.nazwa, 50), emoji: S.emotka(x?.emoji, '🔔'), opis: S.linia(x?.opis, 80), id: /^\d+$/.test(x?.id) ? x.id : null })); return { role: r.length ? r : z.role }; },
  doAI: (d) => ({ ...d, role: d.role.map(({ id, ...x }) => x) }),
  pola: (d) => [{ id: 'lista', label: 'Role', description: 'Jedna w linii: Nazwa | emotka | opis', dlugie: true, max: 2000, value: d.role.map((r) => `${r.nazwa} | ${r.emoji} | ${r.opis}`).join('\n') }],
  zPol: (get, d) => ({ role: (silnik.zTekstu(get('lista'))[0]?.linie || []).map(([nazwa, emoji, opis]) => ({ nazwa, emoji, opis, id: d.role.find((r) => r.nazwa === nazwa)?.id })) }),
  // role powstają przy „Postaw” (te same nazwy = te same role)
  async przygotuj(c, d, zapisz) {
    const { guild, ui, g } = c;
    const stareRole = g.moduly.role?.dane?.role || [];
    for (const r of d.role) {
      const id = r.id || stareRole.find((x) => x.nazwa === r.nazwa)?.id;
      if (id && guild.roles.cache.has(id)) { r.id = id; continue; }
      const nowa = await guild.roles.create({ name: ui.n.rola(r.emoji, r.nazwa), colors: { primaryColor: hexNaLiczbe(ui.marka.kolor) }, permissions: 0n, mentionable: false, reason: 'Aurabot – role do wyboru' });
      await zapisz?.('rola', nowa.id);
      r.id = nowa.id;
    }
    return d;
  },
  rows: ({ ui }, d) => [ui.select('m:role:biore', 'Wybierz Swoje Role!', d.role.map((r, i) => ({ label: r.nazwa, value: i, description: r.opis, emoji: r.emoji })), { min: 0, max: 25 })],
  async handle(i, c, { dane }) {
    const { ui, guild } = c;
    await i.deferReply({ flags: 64 });
    const wybrane = new Set(i.values.map(Number));
    const dodane = [];
    const zdjete = [];
    for (const [n, r] of dane.role.entries()) {
      if (!r.id || !guild.roles.cache.has(r.id) || wybrane.has(n) === i.member.roles.cache.has(r.id)) continue;
      const ok = await (wybrane.has(n) ? i.member.roles.add(r.id) : i.member.roles.remove(r.id)).then(() => true, () => false);
      if (ok) (wybrane.has(n) ? dodane : zdjete).push(`<@&${r.id}>`);
    }
    return i.editReply(ui.forReply(dodane.length || zdjete.length ? ui.panel({ title: 'Twoje Role', ephemeral: true, color: ui.KOLORY.ok, blocks: [[dodane.length ? ui.row('Dodane', dodane.join(' ')) : null, zdjete.length ? ui.row('Zdjęte', zdjete.join(' ')) : null].filter(Boolean).join('\n')] }) : ui.notice('**Nic** się nie __zmieniło__.', 'info')));
  },
};
module.exports = [weryfikacja, powitania, regulamin, faq, role];
