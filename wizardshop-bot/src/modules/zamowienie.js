// 🔮 WizardShop︲ZAMÓWIENIE: „zakupić” przy produkcie → okienko (ile sztuk, płatność, zniżka, coś dla sprzedawcy) → ticket z gotową kwotą.
// Cena bierze się z oferty (z promocją, gdy trwa), do tego wylosowana zniżka i prowizja metody płatności.
// Coś nie gra? „Popraw” otwiera okienko z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const katalog = require('../services/katalog.js');
const kody = require('../services/kody.js');
const produkty = require('./produkty.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const K = config.katalog;
const TX = config.texts.products;

// ───────────── okienko ─────────────
async function pokaz(i, pre = {}) {
  if (!pre.key) return i.reply(await produkty.widokKategorii(i.guildId, true)); // „Zamówienie” z menu ticketów → najpierw wybór produktu
  const p = await katalog.produkt(i.guildId, pre.key);
  if (!p || p.soldOut) return i.reply(ui.notice(p ? TX.soldOutLong : TX.gone, 'err'));
  return i.showModal(
    ui.modal(`zm:form:${p.key}`, p.name, [
      { id: 'qty', label: 'Ile Sztuk?', description: 'Kwota policzy się sama', placeholder: 'np. 1', value: pre.qty || '1', max: 4 },
      { id: 'method', label: 'Metoda Płatności', description: 'Dane do płatności dostaniesz na tickecie', type: 'select', placeholder: 'Wybierz metodę...', options: ustawienia.wlaczone(i.guildId).map((m) => ({ label: m.fee ? `${m.name} (+${m.fee}%)` : m.name, value: m.id, emoji: e(m.emoji), default: m.id === pre.method })) },
      { id: 'code', label: 'Wylosowana Zniżka (Opcjonalnie)', description: 'Wpisz kod, jeśli jakiś masz', placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, required: false, max: 20 },
      { id: 'info', label: 'Coś Dla Sprzedawcy? (Opcjonalnie)', description: 'Wszystko, co przyspieszy zamówienie', style: 'paragraph', placeholder: 'np. link do profilu albo nick', value: pre.info, required: false, max: 300 },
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
// liczba sztuk → zamówienie; { stop } = powód odmowy (używa tego też „Zmień Ilość” na tickecie)
function policz({ unitGr, name }, txt) {
  const qty = Number(String(txt).trim().replace(/^x|x$/i, ''));
  if (!Number.isInteger(qty) || qty < 1 || qty > K.maxSztuk) return { stop: `**Ilość** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(K.maxSztuk)}.` };
  const baseGr = unitGr * qty;
  if (baseGr > K.maxOrder * 100) return { stop: `**Największe** zamówienie to ${ui.code(ui.zl(K.maxOrder * 100))}.` };
  return { baseGr, qty, product: nazwaZ(qty, name) };
}
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; zniżka idzie na końcu, gdy cała reszta się zgadza
async function przygotuj(i, key) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const wpis = { key, qty: v('qty'), method: v('method') };
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, wpis) });
  const p = await katalog.produkt(i.guildId, key);
  if (!p || p.soldOut) return { stop: p ? TX.soldOutLong : TX.gone };
  const { gr: unitGr, promo } = await katalog.cena(i.guildId, p);
  const w = policz({ unitGr, name: p.name }, wpis.qty);
  if (w.stop) return popraw(w.stop);
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === wpis.method); // brak = właściciel właśnie ją wyłączył
  if (!m) return popraw('**Wybierz** metodę __płatności__.');
  const malo = ustawienia.zaMalo(w.baseGr, m);
  if (malo) return popraw(malo);
  const kod = kody.zapis(v('code'));
  const k = kod ? await kody.uzyj(i.guildId, i.user.id, kod) : { pct: 0 };
  if (k.stop) return popraw(k.stop);
  const baseGr = kody.poKodzie(w.baseGr, k.pct);
  return {
    order: { itemKey: p.key, name: p.name, period: p.period, qty: w.qty, unitGr, info: ui.clean(v('info')).slice(0, 300), promoPct: promo?.pct || 0, code: k.code || '', codePct: k.pct },
    product: w.product, method: m.id, baseGr, priceGr: ustawienia.zProwizja(baseGr, m),
    cofnij: k.code ? () => kody.zwolnij(i.guildId, i.user.id, k.code) : null, // ticket jednak nie powstał
  };
}

// ───────────── podpięcie do ticketów ─────────────
const wiersz = (label, value) => ({ label, value });
tickets.rejestrujTyp('zamowienie', {
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? ((await katalog.produkty(i.guildId)).length ? null : TX.none) : config.texts.errors.closed),
  pokaz,
  policz: (t, txt) => policz(t.order, txt),
  wiersze: (t) => [
    wiersz('Produkt', t.order?.name), wiersz('Sztuki', t.order?.qty > 1 ? String(t.order.qty) : ''), wiersz('Czas Trwania', t.order?.period), wiersz('Dla Sprzedawcy', t.order?.info),
    wiersz('Zniżka', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method)),
  ],
  wydaj: (t) => [ui.row('Do Wydania', ui.code(t.product), e('pudelko')), t.order?.info ? ui.row('Dla Sprzedawcy', ui.code(t.order.info), e('info')) : null],
  // ticket zamknięty bez zakupu → zniżka wraca do klienta
  poZamknieciu: async (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null),
});

async function handle(i) {
  const [, akcja, key, method, ...qty] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zamowienie', { key, method, qty: qty.join(':') });
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'zamowienie', () => przygotuj(i, key));
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle };
