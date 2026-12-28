// 🔮 Aurabot︲projekt serwera: schemat dla AI, wbudowany projektant i czyszczenie. Uprawnień AI nie dotyka – wybiera tylko poziom roli i dostęp do kanału.
const S = require('../ai/schemat.js');
const { KANALY, GRUPY, DOSTEPY } = require('../kanaly.js');
const { STYLE_NAZW, rdzen } = require('../style/symbole.js');
const { TLA } = require('../grafika');
const { poprawnyHex, czytelny, zHsl, hsl } = require('../grafika/kolory.js');
const M = require('../ai/motywy.js');
const { dobierz } = require('./nazwy.js');

const POZIOMY = ['zarzad', 'admin', 'mod', 'pomoc', 'klient', 'czlonek', 'ozdoba'];
const FUNKCJE = Object.keys(KANALY);
const SCHEMAT = S.obj({
  nazwa: S.txt('krótka, chwytliwa nazwa serwera, bez emotek i ™ (gdy właściciel podał swoją – dokładnie ta)'),
  emoji: S.txt('jedna emotka marki'),
  kolor: S.txt('kolor akcentu jako #RRGGBB, żywy i czytelny na ciemnym tle'),
  styl: S.jeden(Object.keys(STYLE_NAZW), 'styl nazw kanałów'),
  tlo: S.jeden(Object.keys(TLA), 'tło banerów'),
  role: S.lista(S.obj({ nazwa: S.txt('1–3 słowa'), emoji: S.txt('jedna emotka'), kolor: S.txt('#RRGGBB'), poziom: S.jeden(POZIOMY) }), 'od najważniejszej'),
  kategorie: S.lista(S.obj({
    nazwa: S.txt('1–2 słowa'), emoji: S.txt('jedna emotka'),
    kanaly: S.lista(S.obj({ nazwa: S.txt('1–3 słowa, małe litery'), emoji: S.txt('jedna emotka, inna niż na pozostałych kanałach'), typ: S.jeden(['tekst', 'glos', 'ogloszenia', 'forum']), dostep: S.jeden(DOSTEPY), temat: S.txt('opis kanału w jednym krótkim zdaniu'), funkcja: S.jeden(['brak', ...FUNKCJE]) })),
  })),
});
const wskazowki = () => `Zaprojektuj cały serwer Discord: role, kategorie i kanały.

ZASADY
- 5–8 kategorii, razem 22–38 kanałów, 8–14 ról. Mały albo prosty serwer – bliżej dolnej granicy.
- Wszystko pod temat: nazwy kategorii, kanałów i ról mają czuć klimat (sklep z owocami: „zbiory”, Minecraft: „kopalnia”), ale osoba z zewnątrz musi od razu rozumieć, co gdzie jest.
- "poziom" roli: zarzad (właściciel, współwłaściciel), admin, mod, pomoc (support, sprzedawca, twórca), klient (dostaje się po zakupie), czlonek (dokładnie jedna – dla każdego po weryfikacji), ozdoba (kolory, rangi za aktywność, tematyczne).
- "dostep" kanału: wszyscy (piszą), czytanie (tylko czytają), gosc (tylko weryfikacja), klient, ekipa, admin, zarzad.
- "funkcja" mówi, co bot ma na kanale postawić; każda najwyżej raz, a zwykłe kanały do rozmów mają "brak". Dobierz te, które pasują do opisu:
${FUNKCJE.map((f) => `  ${f} – ${KANALY[f][1]}`).join('\n')}
- Prawie zawsze: weryfikacja, powitania, regulamin, ogloszenia, tickety, czat, panel, logi, transkrypty. Sklep: produkty, platnosci, opinie, legit, klient, kadra. Społeczność: role, poziomy, propozycje, konkursy, pokoje.
- Kanały ekipy (panel, podania, transkrypty, logi) idą do ostatniej, ukrytej kategorii. Kanały głosowe mają dostęp "wszyscy" i swoją kategorię.
- Emotki pasują do tematu, nie powtarzają się.`;

// ───────────── czyszczenie: z tego, co wymyśliło AI, zawsze wychodzi poprawny serwer ─────────────
// role, bez których bot nie zadziała
function uzupelnijRole(plan, kolorOk) {
  const mam = (p) => plan.role.some((r) => r.poziom === p);
  const [h] = hsl(kolorOk);
  if (!mam('zarzad')) plan.role.unshift({ nazwa: 'Właściciel', emoji: '👑', kolor: kolorOk, poziom: 'zarzad' });
  if (!mam('mod') && !mam('admin')) plan.role.splice(1, 0, { nazwa: 'Moderator', emoji: '🛡️', kolor: zHsl(h + 30, 0.8, 0.6), poziom: 'mod' });
  const pierwszy = plan.role.find((r) => r.poziom === 'czlonek');
  plan.role = plan.role.filter((r) => r.poziom !== 'czlonek' || r === pierwszy);
  if (!pierwszy) plan.role.push({ nazwa: 'Społeczność', emoji: '✨', kolor: '#94A3B8', poziom: 'czlonek' });
}
function oczysc(raw = {}, { nazwa, kolor, opis = '', dodatek = false } = {}) {
  const kolorOk = czytelny(poprawnyHex(kolor) || poprawnyHex(raw.kolor) || M.motyw(M.rozpoznaj(opis)).kolor);
  const plan = {
    nazwa: S.linia(nazwa || raw.nazwa, 28) || 'Serwer', emoji: S.emotka(raw.emoji, '✨'), kolor: kolorOk, styl: STYLE_NAZW[raw.styl] ? raw.styl : 'kreska', tlo: TLA[raw.tlo] ? raw.tlo : 'poswiata',
    role: S.porzadek(raw.role, 20, (r) => ({ nazwa: S.linia(r?.nazwa, 30), emoji: S.emotka(r?.emoji, '🔹'), kolor: poprawnyHex(r?.kolor) || kolorOk, poziom: POZIOMY.includes(r?.poziom) ? r.poziom : 'ozdoba' })),
    kategorie: [],
  };
  if (!dodatek) uzupelnijRole(plan, kolorOk);

  const funkcje = new Set();
  let razem = 0;
  for (const k of (Array.isArray(raw.kategorie) ? raw.kategorie : []).slice(0, 14)) {
    const kanaly = S.porzadek(k?.kanaly, 20, (c) => {
      let funkcja = KANALY[c?.funkcja] && !funkcje.has(c.funkcja) ? c.funkcja : null;
      const typ = funkcja ? KANALY[funkcja][4] || (funkcja === 'ogloszenia' ? 'ogloszenia' : 'tekst') : ['tekst', 'glos', 'ogloszenia', 'forum'].includes(c?.typ) ? c.typ : 'tekst';
      const n = S.linia(c?.nazwa, 32).replace(/^#/, '');
      if (!n || razem >= 60) return null;
      razem += 1;
      if (funkcja) funkcje.add(funkcja);
      const dostep = funkcja && funkcja !== 'czat' ? KANALY[funkcja][3] : DOSTEPY.includes(c?.dostep) ? c.dostep : 'wszyscy';
      return { nazwa: typ === 'glos' ? n : n.toLowerCase(), emoji: S.emotka(c?.emoji, funkcja ? KANALY[funkcja][0] : dobierz(n) || (typ === 'glos' ? '🔊' : '💬')), typ, dostep, temat: S.linia(c?.temat, 120), funkcja };
    });
    if (kanaly.length) plan.kategorie.push({ nazwa: S.linia(k?.nazwa, 30) || 'Kanały', emoji: S.emotka(k?.emoji, '📁'), kanaly });
  }
  // panel bota i logi zawsze mają swoje miejsce
  for (const f of dodatek ? [] : ['panel', 'logi']) {
    if (funkcje.has(f)) continue;
    let e = plan.kategorie.find((k) => k.kanaly.every((c) => ['ekipa', 'admin', 'zarzad'].includes(c.dostep)));
    if (!e) plan.kategorie.push((e = { nazwa: 'Ekipa', emoji: '🔒', kanaly: [] }));
    e.kanaly.push({ nazwa: KANALY[f][1], emoji: KANALY[f][0], typ: 'tekst', dostep: KANALY[f][3], temat: '', funkcja: f });
  }
  return plan;
}

// ───────────── wbudowany projektant (bez AI) ─────────────
const kan = (f) => ({ nazwa: KANALY[f][1], emoji: KANALY[f][0], funkcja: f, typ: KANALY[f][4] || 'tekst', dostep: KANALY[f][3], temat: '' });
const zwykly = ([emoji, nazwa, dostep = 'wszyscy', typ = 'tekst']) => ({ emoji, nazwa, dostep, typ, funkcja: 'brak', temat: '' });
const ZACHCIANKI = { tickety: 'ticket|pomoc|support', konkursy: 'konkurs|giveaway|rozdaw', rekrutacja: 'rekrut|nabor|podani', partnerstwa: 'partner', propozycje: 'propozyc|pomysl', poziomy: 'poziom|level|\\bxp\\b|rang', pokoje: 'glosow|pokoj|voice', losowanie: 'losow|drop|nagrod|kolo', urodziny: 'urodzin', faq: 'faq|pytani', zaproszenia: 'zaprosz|invite', asystent: 'asystent|\\bai\\b', ankiety: 'ankiet|glosowan', opinie: 'opini', role: 'role|pingi' };
function wbudowany(opis, { nazwa, ziarno = 0 } = {}) {
  const typ = M.rozpoznaj(opis);
  const t = M.motyw(typ);
  const zakupy = t.zakupy || typ === 'krypto' || M.chce(opis, 'sklep|sprzeda|cennik|produkt|kupi');
  const prosto = M.chce(opis, 'prost|mal[ya]|minimal|kameral');
  const chce = (f) => ZACHCIANKI[f] && M.chce(opis, ZACHCIANKI[f]);
  const w = (f, domyslnie) => (domyslnie && !prosto) || chce(f);
  const emoji = t.emoji;
  const kategorie = [
    { nazwa: 'Start', emoji: '🚪', kanaly: [kan('weryfikacja'), kan('powitania'), kan('regulamin')] },
    { nazwa: 'Informacje', emoji: '📌', kanaly: [kan('ogloszenia'), w('faq', true) && kan('faq'), w('role', true) && kan('role'), kan('kadra'), chce('zaproszenia') && kan('zaproszenia')] },
    zakupy && { nazwa: 'Zakupy', emoji: '🛒', kanaly: [kan('produkty'), kan('platnosci'), kan('klient'), kan('legit'), kan('opinie'), w('losowanie', true) && kan('losowanie')] },
    { nazwa: 'Pomoc', emoji: '🎫', kanaly: [kan('tickety'), w('rekrutacja', true) && kan('rekrutacja'), w('partnerstwa', true) && kan('partnerstwa'), w('partnerstwa', true) && kan('partnerzy'), chce('asystent') && kan('asystent')] },
    t.dzial && { nazwa: t.dzial[1], emoji: t.dzial[0], kanaly: t.dzial[2].map(zwykly) },
    { nazwa: 'Społeczność', emoji: '💬', kanaly: [kan('czat'), kan('komendy'), zwykly(['📸', 'media']), typ !== 'spolecznosc' && zwykly(['😂', 'memy']), w('konkursy', true) && kan('konkursy'), w('propozycje', true) && kan('propozycje'), chce('ankiety') && kan('ankiety'), w('poziomy', !zakupy) && kan('poziomy'), chce('urodziny') && kan('urodziny'), !zakupy && chce('opinie') && kan('opinie')] },
    { nazwa: 'Głosowe', emoji: '🔊', kanaly: [w('pokoje', true) && kan('pokoje'), zwykly(['🔊', 'Rozmowy #1', 'wszyscy', 'glos']), zwykly(['🎮', typ === 'gaming' ? 'Gierka #1' : 'Rozmowy #2', 'wszyscy', 'glos']), zwykly(['🎵', 'Muzyka', 'wszyscy', 'glos'])] },
    { nazwa: 'Ekipa', emoji: '🔒', kanaly: [kan('panel'), zwykly(['🗨️', 'czat ekipy', 'ekipa']), kan('podania'), kan('transkrypty'), kan('logi'), zwykly(['🎙️', 'Narada', 'ekipa', 'glos'])] },
  ].filter(Boolean).map((k) => ({ ...k, kanaly: k.kanaly.filter(Boolean) }));
  const kolor = M.kolorZOpisu(opis) || t.kolor;
  const [h, s] = hsl(kolor);
  const odc = (o, l) => zHsl(h + o, Math.min(1, s), l);
  const role = [
    ['👑', 'Właściciel', kolor, 'zarzad'], ['💠', 'Współwłaściciel', odc(12, 0.62), 'zarzad'], ['⚜️', 'Administrator', odc(24, 0.6), 'admin'], ['🛡️', 'Moderator', odc(40, 0.62), 'mod'], ['🤝', 'Pomocnik', odc(56, 0.64), 'pomoc'],
    ...t.role.filter((r) => r[3]).map(([e, n, k, p]) => [e, n, k, p]),
    zakupy && !t.role.some((r) => r[1] === 'Sprzedawca') && typ !== 'krypto' && typ !== 'kod' && typ !== 'grafika' && ['💼', 'Sprzedawca', '#F59E0B', 'pomoc'],
    ['🚀', 'Booster', '#F472B6', 'ozdoba'], ...t.role.filter((r) => !r[3]).map(([e, n, k]) => [e, n, k, 'ozdoba']),
    zakupy && ['🛍️', 'Klient', odc(-20, 0.68), 'klient'], ['✨', 'Społeczność', '#94A3B8', 'czlonek'],
  ].filter(Boolean).map(([e, n, k, p]) => ({ emoji: e, nazwa: n, kolor: k, poziom: p }));
  return { nazwa: nazwa || M.nazwaZOpisu(opis), emoji, kolor, styl: M.cos(['kreska', 'japonski', 'ramka', 'linia', 'kropka'], ziarno), tlo: ziarno ? M.cos(Object.keys(TLA), ziarno) : t.tlo, role, kategorie };
}

// „Nowa kategoria: kanał 1, kanał 2” – dokładanie kanałów bez AI
function zListy(opis) {
  const grupy = String(opis).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [a, b] = l.includes(':') ? [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)] : ['Nowe Kanały', l]; return { nazwa: a.replace(/^dodaj\s+/i, ''), emoji: '📁', kanaly: b.split(/,| i /).map((x) => x.trim()).filter(Boolean).map((x) => ({ nazwa: x, emoji: '', typ: /g[łl]osow|voice/i.test(x) ? 'glos' : 'tekst', dostep: 'wszyscy', temat: '', funkcja: 'brak' })) }; });
  return { role: [], kategorie: grupy };
}
const dodatekWskazowki = (c) => `Dołóż do istniejącego serwera TYLKO to, o co prosi właściciel (role, kategorie, kanały). Niczego nie powtarzasz. "nazwa", "emoji", "kolor", "styl" i "tlo" bot i tak zostawi po staremu.
JEST JUŻ: ${c.guild.channels.cache.filter((k) => k.type !== 4 && !k.isThread?.()).map((k) => k.name).slice(0, 80).join(', ')}
Role: tylko gdy są potrzebne, z "poziom": "ozdoba", chyba że prośba mówi inaczej. "funkcja": "brak", chyba że prośba dotyczy jednej z nich: ${FUNKCJE.join(', ')}.`;
const funkcjePlanu = (plan) => plan.kategorie.flatMap((k) => k.kanaly.map((c) => c.funkcja)).filter(Boolean);
const ile = (plan) => ({ role: plan.role.length, kategorie: plan.kategorie.length, kanaly: plan.kategorie.reduce((n, k) => n + k.kanaly.length, 0) });
// grupa kategorii (żeby późniejsze kanały trafiały do właściwej)
function grupaKategorii(k) {
  const licz = {};
  for (const c of k.kanaly) {
    const gr = c.funkcja ? KANALY[c.funkcja][2] : c.typ === 'glos' && c.dostep === 'wszyscy' ? 'glosowe' : null;
    if (gr) licz[gr] = (licz[gr] || 0) + 1;
  }
  return Object.entries(licz).sort((a, b) => b[1] - a[1])[0]?.[0] || Object.keys(GRUPY).find((g) => rdzen(GRUPY[g][1]) === rdzen(k.nazwa)) || null;
}
module.exports = { SCHEMAT, wskazowki, dodatekWskazowki, zListy, oczysc, wbudowany, funkcjePlanu, ile, grupaKategorii, POZIOMY };
