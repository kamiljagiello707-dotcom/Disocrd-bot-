// 🔮 Aurabot︲silnik funkcji: jedna definicja w modules/ = teksty z AI albo z wzoru, podgląd, panel na kanale, edycja i obsługa kliknięć.
// Definicja: key, nazwa, ikona, opis, dzial • tytul, gora[], dol[] • schemat, wskazowki, wzor(c, ziarno, opis), oczysc(raw, c) • srodek/rows albo panel(c, dane) • handle, events, tick, wlacz, wylacz
const fs = require('fs');
const path = require('path');
const serwery = require('./serwery.js');
const kanaly = require('./kanaly.js');
const M = require('./ai/motywy.js');
const S = require('./ai/schemat.js');
const { SYSTEM, oSerwerze } = require('./ai/prompty.js');
const { zapytaj, wlaczone } = require('./ai/klient.js');
const limity = require('./ai/limity.js');
const { poKolei, sen } = require('./kolejka.js');

const WYGLAD = 1; // zmiana wyglądu paneli w kodzie → podbij, a bot sam przemaluje panele na wszystkich serwerach
const KOLEJNOSC = ['tickety', 'produkty', 'platnosci', 'opinie', 'legit', 'klient', 'losowanie', 'kadra', 'rekrutacja', 'partnerstwa', 'weryfikacja', 'powitania', 'regulamin', 'faq', 'role', 'ogloszenia', 'konkursy', 'ankiety', 'propozycje', 'poziomy', 'zaproszenia', 'urodziny', 'pokoje', 'statystyki', 'przypominajka', 'wlasny', 'asystent', 'ochrona', 'logi'];
const lista = [];
const wg = {};
function wczytaj() {
  for (const f of fs.readdirSync(path.join(__dirname, 'modules')).filter((x) => x.endsWith('.js'))) {
    for (const m of [].concat(require(path.join(__dirname, 'modules', f)))) {
      m.kanal = m.kanal === undefined ? m.key : m.kanal;
      wg[m.key] = m;
    }
  }
  lista.push(...Object.values(wg).sort((a, b) => KOLEJNOSC.indexOf(a.key) - KOLEJNOSC.indexOf(b.key)));
}

// ───────────── treść: AI → gdy się nie da, wbudowany wzór ─────────────
const wspolne = (m) => (m.gora ? { gora: S.txt('zaczepka'), dol: S.txt('szare wezwanie na dole') } : {});
const schemat = (m) => S.obj({ ...wspolne(m), ...(m.schemat || {}) });
function wzor(c, m, ziarno = 0, opis = '') {
  const baza = m.gora ? { gora: M.zaczepka(c.g.typ, m.key, ziarno) || M.cos(m.gora, ziarno), dol: M.cos(m.dol, ziarno) } : {};
  return { ...baza, ...(m.wzor?.(c, ziarno, opis) || {}) };
}
// po czyszczeniu zawsze zostaje komplet: czego AI nie podało, to bierzemy z wzoru
function oczysc(c, m, raw = {}, ziarno = 0) {
  const z = wzor(c, m, ziarno);
  const d = m.oczysc ? m.oczysc({ ...z, ...raw }, c, z) : { ...z };
  if (m.gora) {
    d.gora = S.tekst(raw.gora, 260) || z.gora;
    d.dol = S.tekst(raw.dol, 180).replace(/\n+/g, ' ') || z.dol;
  }
  return d;
}
const kontekst = (c) => {
  const [r, k] = [Object.keys(c.g.ekipa || {}).map((id) => c.guild.roles.cache.get(id)?.name).filter(Boolean).slice(0, 8), Object.keys(c.g.moduly || {}).filter((x) => c.g.moduly[x]?.wl)];
  return `${oSerwerze(c)}${r.length ? `\nEKIPA: ${r.join(', ')}` : ''}${k.length ? `\nDZIAŁA JUŻ: ${k.join(', ')}` : ''}`;
};
// → { dane, zrodlo: 'ai' | 'wzor', powod }
async function napisz(c, m, { opis = '', poprzednie, zmiana, ziarno = 0 } = {}) {
  let powod = 'klucz';
  if (!m.bezAI && wlaczone()) {
    if (await limity.zajmij(c.guild, 'teksty')) {
      const pytanie = [kontekst(c), `ZADANIE: napisz treść funkcji „${m.nazwa}” (${m.opis}).`, m.wskazowki, opis && `CZEGO CHCE WŁAŚCICIEL: <prosba>${opis}</prosba>`, poprzednie && `OBECNA TREŚĆ: ${JSON.stringify(m.doAI?.(poprzednie) ?? poprzednie)}`, zmiana && `CO ZMIENIĆ (resztę zostaw): <prosba>${zmiana}</prosba>`, ziarno && !zmiana && 'Wymyśl inną wersję niż najbardziej oczywista.'].filter(Boolean).join('\n\n');
      const r = await zapytaj({ system: SYSTEM, pytanie, schemat: schemat(m), effort: 'low', max: 12000 });
      if (r.ok) return { dane: oczysc(c, m, r.dane, ziarno), zrodlo: 'ai' };
      powod = r.powod;
      await limity.oddaj(c.guild, 'teksty');
    } else powod = 'limit';
  }
  if (zmiana) return { dane: null, zrodlo: 'wzor', powod };
  return { dane: oczysc(c, m, wzor(c, m, ziarno, opis), ziarno), zrodlo: 'wzor', powod };
}
// zaczepki do wielu prostych paneli jednym pytaniem (Cały Design)
async function napiszProste(c, moduly) {
  if (!moduly.length || !wlaczone() || !(await limity.zajmij(c.guild, 'teksty'))) return {};
  const pytanie = [kontekst(c), 'ZADANIE: napisz zaczepkę i wezwanie do każdego z tych paneli:', ...moduly.map((m) => `- ${m.key}: ${m.nazwa} – ${m.opis} (${m.menu ? 'menu, więc **Wybierz**' : 'przycisk, więc **Kliknij**'})`)].join('\n');
  const r = await zapytaj({ system: SYSTEM, pytanie, schemat: S.obj({ panele: S.lista(S.obj({ modul: S.jeden(moduly.map((m) => m.key)), gora: S.txt('zaczepka'), dol: S.txt('wezwanie') })) }), effort: 'low', max: 8000 });
  if (!r.ok) { await limity.oddaj(c.guild, 'teksty'); return {}; }
  return Object.fromEntries((r.dane.panele || []).map((p) => [p.modul, p]));
}

// ───────────── panel na kanale ─────────────
async function panel(c, m, dane, stan) {
  if (m.panel) return m.panel(c, dane, stan);
  const { ui } = c;
  return ui.panel({ title: m.tytul, blocks: [ui.zaczepka(dane.gora, m.ikona, dane.dol, m.srodek?.(c, dane))], rows: (await m.rows?.(c, dane)) || [], banner: await ui.baner(m.tytul, m.ikona) });
}
const wiadomosc = async (guild, g, key) => {
  const [k, id] = [kanaly.kanal(guild, g, wg[key].kanal), g.moduly?.[key]?.wiadomosc];
  return k && id ? k.messages.fetch(id).catch(() => null) : null;
};
// włącza funkcję z podaną treścią i stawia (albo podmienia) jej panel → kanał
const postaw = (guild, key, dane, { kanal, zapisz } = {}) =>
  poKolei(`modul:${guild.id}:${key}`, async () => {
    const m = wg[key];
    let c = await serwery.ctx(guild);
    const stara = m.kanal && (await wiadomosc(guild, c.g, key));
    let k = null;
    if (kanal && m.kanal) {
      k = guild.channels.cache.get(kanal) || null;
      if (k) await serwery.ustaw(guild, { [`kanaly.${m.kanal}`]: k.id });
    }
    if (m.kanal && !k) k = await kanaly.zapewnij(guild, m.kanal, zapisz);
    c = await serwery.ctx(guild);
    const gotowe = (await m.przygotuj?.(c, dane, zapisz)) || dane;
    if (m.wielokrotny) {
      await serwery.ustaw(guild, { [`moduly.${key}.wl`]: true });
      await m.wyslij(await serwery.ctx(guild), gotowe, k);
      return k;
    }
    const stan = { ...(c.g.moduly?.[key] || {}), wl: true, dane: gotowe, wyglad: WYGLAD };
    if (m.kanal && !m.bezPanelu) {
      const msg = await k.send(await panel({ ...c, g: { ...c.g, moduly: { ...c.g.moduly, [key]: stan } } }, m, gotowe));
      stan.wiadomosc = msg.id;
      if (stara) await stara.delete().catch(() => {});
    }
    await serwery.ustaw(guild, { [`moduly.${key}`]: stan });
    await m.wlacz?.(await serwery.ctx(guild), zapisz);
    return k;
  });
// ten sam panel z aktualnymi danymi (licznik, produkty, kolor)
async function odswiez(guild, key) {
  const c = await serwery.ctx(guild);
  const m = wg[key];
  if (!serwery.dziala(c.g, key) || !m.kanal || m.bezPanelu || m.wielokrotny) return false;
  const msg = await wiadomosc(guild, c.g, key);
  if (!msg) return false;
  await c.ui.edytuj(msg, await panel(c, m, c.g.moduly[key].dane));
  if (c.g.moduly[key].wyglad !== WYGLAD) await serwery.ustaw(guild, { [`moduly.${key}.wyglad`]: WYGLAD });
  return true;
}
async function odswiezWszystkie(guild, tylkoStare = false) {
  const g = await serwery.daj(guild);
  let n = 0;
  for (const m of lista) {
    if (!g.moduly?.[m.key]?.wl || (tylkoStare && g.moduly[m.key].wyglad === WYGLAD)) continue;
    n += (await odswiez(guild, m.key).catch((err) => (console.error(`⚠️ Panel ${m.key}:`, err.message), false))) ? 1 : 0;
    await sen(300);
  }
  return n;
}
// panele, których wiadomość albo kanał zniknęły, stają jeszcze raz (po cofnięciu, kopii i „Odśwież Panele”)
async function napraw(guild) {
  const g = await serwery.daj(guild);
  let n = 0;
  for (const m of lista) {
    const x = g.moduly?.[m.key];
    if (!x?.wl || m.wielokrotny || !x.dane) continue;
    if (m.kanal && !m.bezPanelu ? await wiadomosc(guild, g, m.key) : !m.kanal || kanaly.kanal(guild, g, m.kanal)) continue;
    n += await postaw(guild, m.key, x.dane).then(() => 1, (err) => (console.error(`⚠️ Panel ${m.key}:`, err.message), 0));
  }
  return n;
}
// panel wraca na dół kanału (opinie, propozycje…): nowa wiadomość, stara znika
const naDol = (guild, key) =>
  poKolei(`modul:${guild.id}:${key}`, async () => {
    const c = await serwery.ctx(guild);
    const m = wg[key];
    const k = kanaly.kanal(guild, c.g, m.kanal);
    if (!k || !serwery.dziala(c.g, key)) return;
    const stara = c.g.moduly[key].wiadomosc;
    const msg = await k.send(await panel(c, m, c.g.moduly[key].dane));
    await serwery.ustaw(guild, { [`moduly.${key}.wiadomosc`]: msg.id });
    if (stara) await k.messages.delete(stara).catch(() => {});
  }).catch((err) => console.error(`⚠️ Panel na dół (${key}):`, err.message));
async function wylacz(guild, key) {
  const c = await serwery.ctx(guild);
  const msg = wg[key].kanal && (await wiadomosc(guild, c.g, key));
  if (msg) await msg.delete().catch(() => {});
  await serwery.ustaw(guild, { [`moduly.${key}.wl`]: false, [`moduly.${key}.wiadomosc`]: undefined });
  await wg[key].wylacz?.(await serwery.ctx(guild));
}

// ───────────── edycja ręczna: „# Dział | opis”, a pod nim pozycje „Nazwa | reszta” ─────────────
const doTekstu = (dzialy) => dzialy.map((d) => [`# ${[d.nazwa, d.opis].filter(Boolean).join(' | ')}`, ...d.linie].join('\n')).join('\n\n');
function zTekstu(t) {
  const out = [];
  for (const l of String(t || '').split('\n').map((x) => x.trim()).filter(Boolean)) {
    const [nazwa, ...reszta] = l.replace(/^#+\s*/, '').split('|').map((x) => x.trim());
    if (l.startsWith('#')) out.push({ nazwa, opis: reszta.join(' | '), linie: [] });
    else {
      if (!out.length) out.push({ nazwa: '', opis: '', linie: [] });
      out[out.length - 1].linie.push([nazwa, ...reszta]);
    }
  }
  return out;
}
const pola = (m, dane) => [
  ...(m.gora ? [{ id: 'gora', label: 'Zaczepka (Góra)', dlugie: true, max: 260, value: dane.gora }, { id: 'dol', label: 'Wezwanie (Dół)', dlugie: true, max: 180, value: dane.dol }] : []),
  ...(m.pola?.(dane) || []),
];
const zPol = (c, m, dane, get) => oczysc(c, m, { ...dane, ...(m.gora && { gora: get('gora'), dol: get('dol') }), ...(m.zPol?.(get, dane) || {}) });

module.exports = { wczytaj, lista, wg, napisz, napiszProste, oczysc, wzor, panel, postaw, odswiez, odswiezWszystkie, napraw, naDol, wylacz, pola, zPol, doTekstu, zTekstu, WYGLAD };
