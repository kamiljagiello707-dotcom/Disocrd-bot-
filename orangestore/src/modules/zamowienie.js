// 🍊 OrangeStore︲ZAMÓWIENIE: „Zakupić” przy produkcie → okienko (ile sztuk, płatność, zniżka, coś dla sprzedawcy) → ticket z gotową kwotą.
// Od ceny odchodzi wylosowana zniżka, potem dolicza się prowizja metody płatności, a ticket od razu trzyma sztukę dla tej osoby (services/katalog.js → zajmij).
// Coś nie gra? „Popraw” otwiera okienko z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const kody = require('../services/kody.js');
const produkty = require('./produkty.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const K = config.katalog;
const TX = config.texts.products;
const sztuk = (n) => ui.odm(n, 'sztuka', 'sztuki', 'sztuk');
const wyprzedane = (guildId) => ui.fill(TX.soldLong, { channel: ids.channelMention(guildId, 'restock', '#restock') });
const zaMaloSztuk = (n) => (n ? `**Zostało** nam tylko ${ui.code(sztuk(n))}.` : TX.reservedLong);

// ───────────── okienko ─────────────
async function pokaz(i, pre = {}) {
  if (!pre.key) return i.reply(await produkty.widokKategorii(i.guildId)); // „Zakup” z menu ticketów → najpierw wybór produktu
  const p = await katalog.produkt(i.guildId, pre.key);
  if (!p) return i.reply(ui.notice(TX.gone, 'err'));
  if (!katalog.wolne(p, await katalog.zajete(i.guildId))) return i.reply(ui.notice(p.stock ? TX.reservedLong : wyprzedane(i.guildId), 'err'));
  return i.showModal(
    ui.modal(`zm:form:${p.key}`, p.name, [
      p.stock === 1 ? null : { id: 'qty', label: 'Ile Sztuk?', placeholder: 'np. 1', value: pre.qty || '1', max: 4 }, // jedna sztuka → nie ma o co pytać
      { id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę...', options: ustawienia.wlaczone(i.guildId).map((m) => ({ label: m.fee ? `${m.name} (+${m.fee}%)` : m.name, value: m.id, emoji: e(m.emoji), default: m.id === pre.method })) },
      { id: 'code', label: 'Wylosowana Zniżka (Opcjonalnie)', placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, value: pre.code, required: false, max: 20 },
      { id: 'info', label: 'Coś Dla Sprzedawcy? (Opcjonalnie)', style: 'paragraph', placeholder: 'np. link do profilu albo nick', value: pre.info, required: false, max: 300 },
    ]),
  );
}
const doPoprawy = (tresc, { key, qty, method, code }) =>
  ui.panel({
    title: 'Uwaga',
    blocks: [ui.quote(tresc, e('nie'))],
    rows: [ui.buttons(ui.button(`zm:fix:${[key, method, code, qty].map((x) => String(x).replace(/:/g, '')).join(':')}`.slice(0, 100), 'Popraw', e('olowek')))],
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
  if (w.qty > max) return { stop: zaMaloSztuk(max) };
  return w.stop ? w : { ...w, baseGr: kody.poKodzie(w.baseGr, t.order.codePct) }; // zniżka z ticketa dalej działa
}
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; sztuki zajmujemy na końcu, gdy cała reszta się zgadza
async function przygotuj(i, key) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return { stop: TX.gone };
  const wpis = { key, method: v('method'), code: kody.zapis(v('code')), qty: v('qty') || '1' };
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, wpis) });
  const w = policz({ unitGr: p.priceGr, name: p.name }, wpis.qty);
  if (w.stop) return popraw(w.stop);
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === wpis.method); // brak = właściciel właśnie ją wyłączył
  if (!m) return popraw('**Wybierz** metodę __płatności__.');
  const malo = ustawienia.zaMalo(w.baseGr, m);
  if (malo) return popraw(malo);
  const { zwolnij, zostalo } = await katalog.zajmij(i.guildId, key, w.qty);
  if (!zwolnij) return zostalo ? popraw(zaMaloSztuk(zostalo)) : { stop: p.stock ? TX.reservedLong : wyprzedane(i.guildId) };
  // kod na samym końcu – użyty przepada, więc cała reszta musi już się zgadzać
  const k = wpis.code ? await kody.uzyj(i.guildId, i.user.id, wpis.code).catch((err) => (zwolnij(), Promise.reject(err))) : { pct: 0 };
  if (k.stop) {
    zwolnij();
    return popraw(k.stop);
  }
  const baseGr = kody.poKodzie(w.baseGr, k.pct);
  return {
    order: { itemKey: p.key, name: p.name, contents: p.info, qty: w.qty, unitGr: p.priceGr, info: ui.clean(v('info')).slice(0, 300), code: k.code || '', codePct: k.pct },
    product: w.product, method: m.id, baseGr, priceGr: ustawienia.zProwizja(baseGr, m),
    zwolnij,
    cofnij: k.code ? () => kody.zwolnij(i.guildId, i.user.id, k.code) : null,
  };
}

// ───────────── podpięcie do ticketów ─────────────
const wiersz = (label, value) => ({ label, value });
const opis = (t) => {
  const { czas, zawiera } = katalog.opis(t.order?.contents, t.order?.name);
  return [wiersz('Czas Trwania', czas), { label: 'Zawiera', value: zawiera && ui.pigulki(zawiera), gotowe: true }];
};
tickets.rejestrujTyp('zamowienie', {
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? ((await katalog.produkty(i.guildId)).length ? null : TX.none) : config.texts.errors.closed),
  pokaz,
  policz: nowaIlosc,
  wiersze: (t) => [
    wiersz('Produkt', t.order?.name), ...opis(t), wiersz('Sztuki', t.order?.qty > 1 ? String(t.order.qty) : ''),
    wiersz('Dla Sprzedawcy', t.order?.info), wiersz('Zniżka', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method)),
  ],
  // ticket zamknięty bez zakupu → zniżka wraca do klienta
  poZamknieciu: (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null),
});

async function handle(i) {
  const [, akcja, key, method, code, qty] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zamowienie', { key, method, code, qty });
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'zamowienie', () => przygotuj(i, key));
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle };
