// Automatyczna kontrola długości tekstu (limity z CLAUDE.md, sekcja 6.2).
const LIMITY = {
  slowaZdanie: 12,
  panelZdania: 3,
  panelWiersze: 3,
  panelZnaki: 220,
  noticeSlowa: 10,
  przyciskSlowa: 4,
  opcjaOpis: [2, 5],
  pytanieSlowa: 6,
};

function teksty(komponenty, out = []) {
  for (const c of komponenty || []) {
    if (c.type === 10) out.push(c.content);
    if (c.components) teksty(c.components, out);
  }
  return out;
}

function interakcje(komponenty, out = { przyciski: [], selecty: [] }) {
  for (const c of komponenty || []) {
    if (c.type === 2) out.przyciski.push(c);
    if (c.type === 3) out.selecty.push(c);
    if (c.components) interakcje(c.components, out);
    if (c.accessory) interakcje([c.accessory], out);
  }
  return out;
}

const czysc = (s) =>
  s
    .replace(/`[^`]*`/g, ' X ')
    .replace(/<a?:\w+:\d+>/g, ' ')
    .replace(/<(@[!&]?|#)\d+>/g, ' X ')
    .replace(/<t:\d+(:\w)?>/g, ' X ')
    .replace(/[*_~|ˈ»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const slowa = (s) => czysc(s).split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w));

/** Rozbiór treści: nagłówki, zdania, wiersze danych. */
function rozbierz(tresci) {
  const wynik = { naglowek: null, zdania: [], wiersze: 0, znakiZdan: 0, sekcje: 0 };
  for (const t of tresci) {
    for (let linia of t.split('\n')) {
      if (!linia.trim()) continue;
      if (/^#\s*```/.test(linia)) {
        wynik.naglowek = 'duzy';
        continue;
      }
      if (/^```/.test(linia)) {
        wynik.naglowek = wynik.naglowek || 'maly';
        continue;
      }
      if (/^-#\s.*©/.test(linia)) continue; // stopka
      if (/^###\s/.test(linia)) {
        wynik.sekcje++;
        continue;
      }
      linia = linia.replace(/^>\s?/, '');
      const szary = /^-#\s/.test(linia);
      linia = linia.replace(/^-#\s/, '');
      const li = /^-\s/.test(linia);
      linia = linia.replace(/^-\s/, '');
      linia = linia.replace(/^(<a?:\w+:\d+>|`[^`]+`|»)\s*ˈ\s*/, '');
      if (li || /^\*\*[^*]+[:?]\*\*/.test(linia)) {
        wynik.wiersze++;
        continue;
      }
      if (/^(<@[!&]?\d+>\s*\|?\s*)+$/.test(linia.trim()) || /^\|\s*<@/.test(linia.trim())) continue; // linia pingów nad ramką
      // „np.” to nie koniec zdania; wykrzyknik 1–2 słów („Gotowe!”, „Hola hola!”) to część zdania (jak w CLAUDE.md)
      const kawalki = czysc(linia.replace(/\bnp\./g, 'np'))
        .split(/(?<=[.!?…])\s+/)
        .filter((z) => slowa(z).length);
      const zd = [];
      for (const k of kawalki) {
        if (zd.length && slowa(zd[zd.length - 1]).length <= 2 && /!$/.test(zd[zd.length - 1])) zd[zd.length - 1] += ` ${k}`;
        else if (zd.length && slowa(k).length <= 1) zd[zd.length - 1] += ` ${k}`;
        else zd.push(k);
      }
      for (const z of zd) wynik.zdania.push({ tekst: z, slowa: slowa(z).length, szary });
      wynik.znakiZdan += czysc(linia).length;
    }
  }
  return wynik;
}

/**
 * Sprawdza jeden zapisany payload. Zwraca listę naruszeń.
 * rodzaj z atrapy: kanal | pv | prywatna | reply | update | modal | ...:edit
 */
function sprawdz(wpis) {
  const bledy = [];
  const gdzie = `${wpis.gdzie} [${wpis.rodzaj}]`;
  const dodaj = (m) => bledy.push(`${gdzie}: ${m}`);

  if (wpis.rodzaj === 'modal') {
    for (const l of wpis.payload.components || []) {
      if (slowa(l.label).length > LIMITY.pytanieSlowa) dodaj(`pytanie > ${LIMITY.pytanieSlowa} słów: „${l.label}”`);
      const c = l.component;
      if (c?.type === 4 && c.placeholder && !/^np\./.test(c.placeholder)) dodaj(`placeholder to nie przykład: „${c.placeholder}”`);
    }
    return bledy;
  }

  const kompo = wpis.payload.components || [];
  const r = rozbierz(teksty(kompo));
  const { przyciski, selecty } = interakcje(kompo);
  const log = /^#logi-/.test(wpis.gdzie);
  const pv = wpis.rodzaj === 'pv' || /^PV/.test(wpis.gdzie);
  const prywatna = ['prywatna', 'update'].includes(wpis.rodzaj) || /^interakcja/.test(wpis.gdzie);
  const panel = r.naglowek === 'duzy' && r.sekcje === 0;

  for (const z of r.zdania) if (z.slowa > LIMITY.slowaZdanie) dodaj(`zdanie ${z.slowa} słów (max ${LIMITY.slowaZdanie}): „${z.tekst}”`);

  if (log) {
    if (r.zdania.length) dodaj(`log ma zdania: „${r.zdania.map((z) => z.tekst).join(' | ')}”`);
  } else if (panel) {
    if (r.zdania.length > LIMITY.panelZdania) dodaj(`panel ma ${r.zdania.length} zdań (max ${LIMITY.panelZdania})`);
    const platnosci = /płatno/i.test(teksty(kompo)[0] || '');
    if (!platnosci && r.wiersze > LIMITY.panelWiersze) dodaj(`panel ma ${r.wiersze} wierszy danych (max ${LIMITY.panelWiersze})`);
    if (r.znakiZdan > LIMITY.panelZnaki) dodaj(`treść bez wierszy ${r.znakiZdan} znaków (max ${LIMITY.panelZnaki})`);
  } else if (r.naglowek === 'duzy') {
    // karta ticketu: tylko 1 szare zdanie
    if (r.zdania.length > 1) dodaj(`karta ticketu ma ${r.zdania.length} zdań (max 1)`);
  } else if (prywatna && !r.naglowek) {
    if (r.zdania.length !== 1) dodaj(`potwierdzenie/błąd ma ${r.zdania.length} zdań (ma być 1)`);
    else if (r.zdania[0].slowa > LIMITY.noticeSlowa) dodaj(`potwierdzenie ${r.zdania[0].slowa} słów (max ${LIMITY.noticeSlowa}): „${r.zdania[0].tekst}”`);
  } else if (prywatna) {
    if (r.zdania.length > 1) dodaj(`odpowiedź prywatna ma ${r.zdania.length} zdań (max 1)`);
  } else if (pv || r.naglowek === 'maly') {
    const zwykle = r.zdania.filter((z) => !z.szary).length;
    if (zwykle > 1) dodaj(`PV/karta ma ${zwykle} zwykłych zdań (max 1 + wezwanie)`);
    if (r.zdania.filter((z) => z.szary).length > 1) dodaj('więcej niż 1 wezwanie');
  } else if (r.zdania.length > 2) dodaj(`komunikat ma ${r.zdania.length} zdań (max 2)`);

  for (const b of przyciski) {
    const l = (b.label || '').replace(/^ˈ\s*/, '');
    if (!/^ˈ /.test(b.label || '')) dodaj(`przycisk bez „ˈ ”: „${b.label}”`);
    if (!/Kliknij, aby/.test(l) && slowa(l).length > LIMITY.przyciskSlowa) dodaj(`przycisk > ${LIMITY.przyciskSlowa} słów: „${l}”`);
  }
  for (const s of selecty) {
    if (!/ˈ /.test(s.placeholder || '')) dodaj(`placeholder menu bez „ˈ”: „${s.placeholder}”`);
    const ikony = new Set();
    for (const o of s.options) {
      if (!/^ˈ /.test(o.label)) dodaj(`opcja bez „ˈ ”: „${o.label}”`);
      if (o.description) {
        const n = slowa(o.description).length;
        if (n < LIMITY.opcjaOpis[0] || n > LIMITY.opcjaOpis[1]) dodaj(`opis opcji ${n} słów: „${o.description}”`);
        if (/kliknij/i.test(o.description)) dodaj(`opis opcji z „Kliknij”: „${o.description}”`);
      }
      const ik = o.emoji?.id || o.emoji?.name;
      if (ik && ikony.has(ik) && !/^(oc|tk:dodaj|tk:usun)/.test(s.custom_id)) dodaj(`powtórzona ikona w menu: ${o.label}`);
      if (ik) ikony.add(ik);
    }
  }

  // wypełniacze z listy zakazanych
  const caly = teksty(kompo).join('\n');
  for (const zakaz of [/Tutaj możesz/i, /W tym miejscu/i, /Poniżej znajdziesz/i, /Pamiętaj, że/i, /Informujemy/i, /Uprzejmie/i, /pomyślnie/i, /Użytkownik(?! )/, /w naszym systemie/i, /W razie pytań/i]) {
    if (zakaz.test(caly.replace(/Informacje O Użytkowniku/g, ''))) dodaj(`zakazany wypełniacz ${zakaz}`);
  }
  return bledy;
}

module.exports = { sprawdz, rozbierz, slowa, LIMITY };
