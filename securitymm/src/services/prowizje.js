// 🛡️ SecurityMm™︲PROWIZJE: progi (config.fees albo Panel Admina → Zmień Prowizje) i podział kosztów między strony. Wszystko w groszach.
const ustawienia = require('./ustawienia.js');

const progi = (guildId) => ustawienia.wez(guildId, 'fees');
const zlote = (n) => Math.round(Number(n || 0) * 100);

const zProgu = (t, gr) => (t.fixed !== undefined && t.fixed !== null ? zlote(t.fixed) : Math.ceil((gr * Number(t.pct || 0)) / 100));

// prowizja od kwoty: pierwszy próg, w którym się mieści. Wyższa kwota nigdy nie kosztuje mniej niż niższa (501 PLN po 4% nie wyjdzie taniej niż 500 PLN po 5%),
// a prowizja nie jest mniejsza niż minimum ani większa niż sama kwota.
function policz(guildId, gr) {
  const { min, tiers } = progi(guildId);
  let fee = zlote(min);
  for (const t of tiers) {
    const doKwoty = t.upTo === null ? Infinity : zlote(t.upTo);
    fee = Math.max(fee, zProgu(t, Math.min(gr, doKwoty)));
    if (gr <= doKwoty) break;
  }
  return Math.min(gr, fee);
}

// kto ile płaci. mm: kupujący wpłaca, sprzedający dostaje • swap: wpłacana jest sama prowizja
function podzial(kind, amountGr, feeGr, feeFrom) {
  if (kind === 'swap') return { payInGr: feeGr, payOutGr: 0 };
  const kupujacy = feeFrom === 'buyer' ? feeGr : feeFrom === 'half' ? Math.ceil(feeGr / 2) : 0;
  return { payInGr: amountGr + kupujacy, payOutGr: amountGr - (feeGr - kupujacy) };
}
const licz = (guildId, { kind = 'mm', amountGr, feeFrom = 'buyer' }) => {
  const feeGr = policz(guildId, amountGr);
  return { feeGr, ...podzial(kind, amountGr, feeGr, feeFrom) };
};

// ───────────── edycja progów (Panel Admina) ─────────────
// jedna linijka = jeden próg: „100 = 5 PLN”, „500 = 5%”, „reszta = 3%” → { tiers } albo { blad }
const liczba = (s) => Number(String(s).replace(',', '.'));
function zTekstu(tekst) {
  const linie = String(tekst || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!linie.length || linie.length > 10) return { blad: '**Wpisz** od __1 do 10__ progów.' };
  const tiers = [];
  for (const l of linie) {
    const m = /^(?:do\s*)?(reszta|wy[żz]ej|\d{1,6}(?:[.,]\d{1,2})?)\s*(?:pln|zł|zl)?\s*[=:-]\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(%|pln|zł|zl)$/i.exec(l);
    if (!m) return { blad: `**Nie rozumiem** linijki \`${l.replace(/`/g, '').slice(0, 60)}\`. Zapisz ją np. tak: \`500 = 5%\`.` };
    const ile = liczba(m[2]);
    const reszta = /^(reszta|wy)/i.test(m[1]);
    if (m[3] === '%' && ile > 50) return { blad: '**Prowizja** może mieć najwyżej __50%__.' };
    tiers.push({ upTo: reszta ? null : liczba(m[1]), ...(m[3] === '%' ? { pct: ile } : { fixed: ile }) });
  }
  if (tiers.slice(0, -1).some((t) => t.upTo === null)) return { blad: 'Próg **„reszta”** może być tylko __na końcu__.' };
  if (tiers.some((t, n) => n && t.upTo !== null && t.upTo <= tiers[n - 1].upTo)) return { blad: '**Kwoty** wpisz od __najmniejszej__ do największej.' };
  if (tiers[tiers.length - 1].upTo !== null) return { blad: '**Ostatnia** linijka to stawka dla wyższych kwot, np. __reszta = 3%__.' };
  return { tiers };
}
const doTekstu = (tiers) => tiers.map((t) => `${t.upTo === null ? 'reszta' : t.upTo} = ${t.fixed !== undefined && t.fixed !== null ? `${t.fixed} PLN` : `${t.pct}%`}`).join('\n');

module.exports = { progi, policz, podzial, licz, zTekstu, doTekstu };
