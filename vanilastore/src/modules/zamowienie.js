// 🍦 VanilaStore︲ZAMÓWIENIE: „Kup Teraz” przy produkcie → okienko (ile sztuk, płatność, coś dla sprzedawcy) → ticket z gotową kwotą.
// Do ceny z cennika dolicza się prowizja metody płatności, a ticket od razu trzyma sztukę dla tej osoby (services/katalog.js → zajmij).
// Coś nie gra? „Popraw” otwiera okienko z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const katalog = require('../services/katalog.js');
const produkty = require('./produkty.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const K = config.katalog;
const TX = config.texts.products;
const sztuk = (n) => ui.odm(n, 'sztuka', 'sztuki', 'sztuk');
const zaMaloSztuk = (n) => (n ? `**Zostało** nam tylko ${ui.code(sztuk(n))}.` : TX.soldLong);

// ───────────── okienko ─────────────
async function pokaz(i, pre = {}) {
  if (!pre.key) return i.reply(await produkty.widokKategorii(i.guildId)); // „Zakup” z menu ticketów → najpierw wybór produktu
  const p = await katalog.produkt(i.guildId, pre.key);
  if (!p) return i.reply(ui.notice(TX.gone, 'err'));
  if (!katalog.wolne(p, await katalog.zajete(i.guildId))) return i.reply(ui.notice(p.stock ? TX.reservedLong : TX.soldLong, 'err'));
  return i.showModal(
    ui.modal(`zm:form:${p.key}`, p.name, [
      p.stock === 1 ? null : { id: 'qty', label: 'Ile Sztuk?', placeholder: 'np. 1', value: pre.qty || '1', max: 4 }, // konto w jednej sztuce → nie ma o co pytać
      { id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę...', options: ustawienia.wlaczone(i.guildId).map((m) => ({ label: m.fee ? `${m.name} (+${m.fee}%)` : m.name, value: m.id, emoji: e(m.emoji), default: m.id === pre.method })) },
      { id: 'info', label: 'Coś Dla Sprzedawcy? (Opcjonalnie)', style: 'paragraph', placeholder: 'np. nick w grze albo platforma', value: pre.info, required: false, max: 300 },
    ]),
  );
}
const doPoprawy = (tresc, { key, qty, method }) =>
  ui.panel({
    title: 'Uwaga',
    blocks: [ui.quote(tresc, e('nie'))],
    rows: [ui.buttons(ui.button(`zm:fix:${key}:${method}:${String(qty).replace(/:/g, '')}`.slice(0, 100), 'Popraw', e('olowek')))],
    ephemeral: true,
    color: ui.KOLORY.err,
    footer: 'Zamówienie',
  });
const nazwaZ = (qty, name) => (qty > 1 ? `${qty}x ${name}` : name);
// liczba sztuk → zamówienie; { stop } = powód odmowy
function policz({ unitGr, name }, txt) {
  const qty = Number(String(txt).trim().replace(/^x|x$/i, ''));
  if (!Number.isInteger(qty) || qty < 1 || qty > K.maxSztuk) return { stop: `**Ilość** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(K.maxSztuk)}.` };
  const baseGr = unitGr * qty;
  if (baseGr > K.maxOrder * 100) return { stop: `**Największe** zamówienie to ${ui.code(ui.zl(K.maxOrder * 100))}.` };
  return { baseGr, qty, product: nazwaZ(qty, name) };
}
// „Zmień Ilość” na tickecie: cena z chwili zakupu, a sztuk najwyżej tyle, ile zostało razem z tymi z ticketa
async function nowaIlosc(t, txt) {
  const w = policz(t.order, txt);
  const p = w.stop || w.qty <= t.order.qty ? null : await katalog.jeden(t.guildId, t.order.itemKey, 'produkt');
  const max = p ? katalog.wolne(p, await katalog.zajete(t.guildId)) + t.order.qty : Infinity;
  return w.qty > max ? { stop: zaMaloSztuk(max) } : w;
}
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; sztuki zajmujemy na końcu, gdy cała reszta się zgadza
async function przygotuj(i, key) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return { stop: TX.gone };
  const wpis = { key, qty: v('qty') || '1', method: v('method') };
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, wpis) });
  const w = policz({ unitGr: p.priceGr, name: p.name }, wpis.qty);
  if (w.stop) return popraw(w.stop);
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === wpis.method); // brak = właściciel właśnie ją wyłączył
  if (!m) return popraw('**Wybierz** metodę __płatności__.');
  const malo = ustawienia.zaMalo(w.baseGr, m);
  if (malo) return popraw(malo);
  const { zwolnij, zostalo } = await katalog.zajmij(i.guildId, key, w.qty);
  if (!zwolnij) return zostalo ? popraw(zaMaloSztuk(zostalo)) : { stop: p.stock ? TX.reservedLong : TX.soldLong };
  return {
    order: { itemKey: p.key, name: p.name, contents: p.info, qty: w.qty, unitGr: p.priceGr, info: ui.clean(v('info')).slice(0, 300) },
    product: w.product, method: m.id, baseGr: w.baseGr, priceGr: ustawienia.zProwizja(w.baseGr, m),
    zwolnij,
  };
}

// ───────────── podpięcie do ticketów ─────────────
const wiersz = (label, value) => ({ label, value });
tickets.rejestrujTyp('zamowienie', {
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? ((await katalog.produkty(i.guildId)).length ? null : TX.none) : config.texts.errors.closed),
  pokaz,
  policz: nowaIlosc,
  wiersze: (t) => [
    wiersz('Produkt', t.order?.name), wiersz('Zawiera', t.order?.contents), wiersz('Sztuki', t.order?.qty > 1 ? String(t.order.qty) : ''),
    wiersz('Dla Sprzedawcy', t.order?.info), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method)),
  ],
  wydaj: (t) => [ui.row('Do Wydania', ui.code(t.product), e('pudelko')), t.order?.info ? ui.row('Dla Sprzedawcy', ui.code(t.order.info), e('info')) : null],
});

async function handle(i) {
  const [, akcja, key, method, ...qty] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zamowienie', { key, method, qty: qty.join(':') });
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'zamowienie', () => przygotuj(i, key));
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle };
