// FluxCode – liczenie ceny zamówienia. Ten sam plik używa strona (podgląd) i serwer (prawdziwa cena),
// więc cena w konfiguratorze zawsze zgadza się z tą, którą zapisujemy w bazie.

const zaokr = (n) => Math.round(n * 100) / 100;

/**
 * @param {object} oferta – zawartość oferta.json
 * @param {{kategoria:string, pakiet:string, dodatki?:string[]}} wybor
 * @param {number} [rabatProcent] – rabat z kodu (0–90)
 * @param {number|null} [cenaUstalona] – cena pakietu „Custom” ustalona przez admina
 */
export function wylicz(oferta, wybor, rabatProcent = 0, cenaUstalona = null) {
  const kat = oferta.kategorie.find((k) => k.id === wybor.kategoria);
  if (!kat) return null;
  const pakiet = kat.pakiety.find((p) => p.id === wybor.pakiet);
  if (!pakiet) return null;

  const dodatki = [...new Set(Array.isArray(wybor.dodatki) ? wybor.dodatki : [])]
    .map((id) => oferta.dodatki.find((d) => d.id === id && d.dla.includes(kat.id)))
    .filter(Boolean);
  const jednorazowe = dodatki.filter((d) => !d.okres);
  const miesieczne = dodatki.filter((d) => d.okres);

  const cenaPakietu = pakiet.cena ?? (Number.isFinite(cenaUstalona) ? cenaUstalona : null);
  const doUstalenia = cenaPakietu === null;
  const procent = Math.max(0, Math.min(90, Number(rabatProcent) || 0));
  const suma = zaokr((cenaPakietu ?? 0) + jednorazowe.reduce((s, d) => s + d.cena, 0));
  const rabat = zaokr((suma * procent) / 100);

  return {
    kat,
    pakiet,
    dodatki,
    cenaPakietu,
    suma,
    rabat,
    rabatProcent: procent,
    doZaplaty: zaokr(suma - rabat),
    miesiecznie: zaokr(miesieczne.reduce((s, d) => s + d.cena, 0)),
    doUstalenia,
  };
}

// ───────── kreator bota: najmniejszy pakiet, który ma wszystkie wybrane moduły ─────────
export function pakietKreatora(oferta, moduly = []) {
  const k = oferta.kreator;
  if (!k) return null;
  let max = 0;
  for (const id of moduly) {
    const m = k.moduly.find((x) => x.id === id);
    if (m) max = Math.max(max, k.kolejnosc.indexOf(m.od));
  }
  return k.kolejnosc[max];
}

// czy wybrany pakiet mieści moduły z kreatora (Custom mieści wszystko)
export function pakietWystarczy(oferta, pakiet, moduly = []) {
  const k = oferta.kreator;
  if (!k) return true;
  return k.kolejnosc.indexOf(pakiet) >= k.kolejnosc.indexOf(pakietKreatora(oferta, moduly));
}
