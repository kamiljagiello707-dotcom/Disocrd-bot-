// 🌴 BeachShop︲ZAMÓWIENIE: okienko (produkt, ilość, płatność, zniżka, coś dla sprzedawcy) → ticket.
// „Kup Teraz” przy produkcie wpisuje jego nazwę sam, a „Zakup” z menu ticketów otwiera puste okienko i klient pisze, czego chce.
// Wpisany produkt jest w ofercie → kwota liczy się od razu. Nie ma go tam → ticket stoi bez ceny, a podaje ją sprzedawca („Ustaw Cenę”).
// Od ceny odchodzi wylosowana zniżka, potem dolicza się prowizja metody płatności, a ticket od razu trzyma sztukę dla tej osoby (services/katalog.js → zajmij).
// Coś nie gra? „Popraw” otwiera okienko z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const kody = require('../services/kody.js');
const promocje = require('../services/promocje.js');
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
  const p = pre.key ? await katalog.produkt(i.guildId, pre.key) : null;
  if (pre.key && !p) return i.reply(ui.notice(TX.gone, 'err'));
  if (p && !katalog.wolne(p, await katalog.zajete(i.guildId))) return i.reply(ui.notice(p.stock ? TX.reservedLong : wyprzedane(i.guildId), 'err'));
  return i.showModal(
    ui.modal(`zm:form:${p?.key || ''}`, 'Zamówienie', [
      { id: 'name', label: 'Produkt', placeholder: 'np. Nitro Gift 1 Miesiąc', value: p?.name || pre.name, min: 2, max: 80 },
      p?.stock === 1 ? null : { id: 'qty', label: 'Ilość', placeholder: 'np. 1', value: pre.qty || '1', max: 4 }, // jedna sztuka → nie ma o co pytać
      { id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz Metodę Płatności!', options: ustawienia.wlaczone(i.guildId).map((m) => ({ label: m.fee ? `${m.name} (+${m.fee}%)` : m.name, value: m.id, emoji: e(m.emoji), default: m.id === pre.method })) },
      { id: 'code', label: 'Wylosowana Zniżka (Opcjonalnie)', placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, value: pre.code, required: false, max: 20 },
      { id: 'info', label: 'Coś Dla Sprzedawcy? (Opcjonalnie)', style: 'paragraph', placeholder: 'np. link do profilu albo nick', value: pre.info, required: false, max: 300 },
    ]),
  );
}
// nazwa idzie na koniec – gdy się nie mieści (limit 100 znaków), ucina się tylko ona
const doPoprawy = (tresc, { key, qty, method, code, name }) =>
  ui.panel({
    title: 'Uwaga',
    blocks: [ui.quote(tresc, e('nie'))],
    rows: [ui.buttons(ui.button(`zm:fix:${[key, method, code, qty, name].map((x) => String(x).replace(/:/g, '')).join(':')}`.slice(0, 100).replace(/[\ud800-\udbff]$/, ''), 'Popraw', e('olowek')))],
    ephemeral: true,
    color: ui.KOLORY.err,
    footer: 'Zamówienie',
  });
const ZA_DUZO = `**Największe** zamówienie to ${ui.code(ui.zl(K.maxOrder * 100))}.`;
const nazwaZ = (qty, name) => (qty > 1 ? `${qty}x ${name}` : name);
// liczba sztuk → zamówienie; { stop } = powód odmowy
function policz({ unitGr, name }, txt) {
  const qty = Number(String(txt).trim().replace(/^x|x$/i, ''));
  if (!Number.isInteger(qty) || qty < 1 || qty > K.maxSztuk) return { stop: `**Ilość** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(K.maxSztuk)}.` };
  const baseGr = unitGr * qty;
  if (baseGr > K.maxOrder * 100) return { stop: ZA_DUZO };
  return { baseGr, qty, product: nazwaZ(qty, name) };
}
// „Zmień Ilość” na tickecie: cena z chwili zakupu, a sztuk najwyżej tyle, ile zostało razem z tymi z ticketa
async function nowaIlosc(t, txt) {
  const w = policz(t.order, txt);
  if (!w.stop && !t.order.itemKey) {
    const fullGr = Math.round((t.order.fullGr / t.order.qty) * w.qty); // produkt spoza oferty: cena od sprzedawcy rośnie razem z ilością
    return fullGr > K.maxOrder * 100 ? { stop: ZA_DUZO } : { ...w, fullGr, baseGr: fullGr && kody.poKodzie(fullGr, t.order.codePct) };
  }
  const p = w.stop || w.qty <= t.order.qty ? null : await katalog.jeden(t.guildId, t.order.itemKey, 'produkt');
  const max = p ? katalog.wolne(p, await katalog.zajete(t.guildId)) + t.order.qty : Infinity;
  if (w.qty > max) return { stop: zaMaloSztuk(max) };
  return w.stop ? w : { ...w, baseGr: kody.poKodzie(w.baseGr, t.order.codePct) }; // zniżka z ticketa dalej działa
}
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; sztuki zajmujemy na końcu, gdy cała reszta się zgadza
async function przygotuj(i, key) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const klikniety = key ? await katalog.produkt(i.guildId, key) : null;
  if (key && !klikniety) return { stop: TX.gone };
  const nazwa = ui.clean(v('name')).replace(/\s+/g, ' ').slice(0, 80);
  const bezZmian = klikniety && (!nazwa || katalog.taSama(nazwa, klikniety.name)); // nazwy spod „Kup Teraz” nikt nie ruszał
  const p = bezZmian ? klikniety : await katalog.dopasuj(i.guildId, nazwa);
  const wpis = { key: bezZmian ? key : '', method: v('method'), code: kody.zapis(v('code')), qty: v('qty') || '1', name: bezZmian ? '' : nazwa };
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, wpis) });
  if (!p && !/[\p{L}\d]/u.test(nazwa)) return popraw('**Wpisz**, jaki __produkt__ Cię interesuje.');
  const { promo, gr: unitGr } = p ? await promocje.wycen(i.guildId, p) : { promo: null, gr: 0 }; // cena z trwającej promocji
  if (promo && wpis.code && !config.promo.withCodes) return popraw(config.texts.promo.code);
  const w = policz({ unitGr, name: p?.name || nazwa }, wpis.qty);
  if (w.stop) return popraw(w.stop);
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === wpis.method); // brak = właściciel właśnie ją wyłączył
  if (!m) return popraw('**Wybierz** metodę __płatności__.');
  const malo = p && ustawienia.zaMalo(w.baseGr, m);
  if (malo) return popraw(malo);
  const { zwolnij, zostalo } = p ? await katalog.zajmij(i.guildId, p.key, w.qty) : { zwolnij: () => {} };
  if (!zwolnij) {
    const powod = zostalo ? zaMaloSztuk(zostalo) : p.stock ? TX.reservedLong : wyprzedane(i.guildId);
    return zostalo || !bezZmian ? popraw(powod) : { stop: powod }; // klikniętego produktu już nie ma → nie ma czego poprawiać
  }
  // kod na samym końcu – użyty przepada, więc cała reszta musi już się zgadzać
  const k = wpis.code ? await kody.uzyj(i.guildId, i.user.id, wpis.code).catch((err) => (zwolnij(), Promise.reject(err))) : { pct: 0 };
  if (k.stop) {
    zwolnij();
    return popraw(k.stop);
  }
  const baseGr = p ? kody.poKodzie(w.baseGr, k.pct) : 0;
  return {
    order: { itemKey: p?.key || '', name: p?.name || nazwa, contents: p?.info || '', qty: w.qty, unitGr, info: ui.clean(v('info')).slice(0, 300), code: k.code || '', codePct: k.pct, promo: promo?.name || '', promoPct: promo?.pct || 0 },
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
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? null : config.texts.errors.closed),
  pokaz,
  policz: nowaIlosc,
  // cena od sprzedawcy → cena do zapłaty; przy produkcie spoza oferty zniżka klienta odchodzi sama
  cena: (t, gr) => {
    if (!t.order || t.order.itemKey) return gr;
    t.order.fullGr = gr;
    return kody.poKodzie(gr, t.order.codePct);
  },
  wiersze: (t) => [
    wiersz('Produkt', t.order?.name), ...opis(t), wiersz('Sztuki', t.order?.qty > 1 ? String(t.order.qty) : ''),
    wiersz('Dla Sprzedawcy', t.order?.info), wiersz('Promocja', t.order?.promoPct ? `${t.order.promo} (-${t.order.promoPct}%)` : ''), wiersz('Zniżka', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method)),
  ],
  // ticket zamknięty bez zakupu → zniżka wraca do klienta
  poZamknieciu: (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null),
});

async function handle(i) {
  const [, akcja, key, method, code, qty, name] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zamowienie', { key, method, code, qty, name });
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'zamowienie', () => przygotuj(i, key));
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle };
