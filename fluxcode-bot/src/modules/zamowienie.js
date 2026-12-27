// 🤖 FluxCode︲ZAMÓWIENIA: „Zamów” przy produkcie → okienko z pytaniami pod ten rodzaj projektu (config.katalog.pytania) i metodą
// płatności → ticket z odpowiedziami i ceną z cennika (razem z prowizją metody). Ticket od razu trzyma wolne miejsce (services/katalog.js).
// Cena „Do Ustalenia” i ROZBUDOWA (nowe funkcje w gotowym projekcie): kwotę ustala developer – Ustawienia Ticketa → „Ustal Cenę”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const produkty = require('./produkty.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const K = config.katalog;
const TX = config.texts.products;
const zajete = (guildId) => ui.fill(TX.full, { channel: ids.channelMention(guildId, 'restock', '#restock') });
const pytaniaDla = (p) => K.pytania[p.kategoria.icon] || K.pytania.inne;

// ───────────── okienko ─────────────
// ostatnie pole każdego zamówienia; przy znanej cenie są tu tylko metody, które ją przyjmą (minimalna kwota)
const metodyDla = (guildId, gr) => ustawienia.wlaczone(guildId).filter((m) => !gr || !ustawienia.zaMalo(gr, m));
const poleMetody = (metody) => ({
  id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę...',
  options: metody.map((m) => ({ label: m.fee ? `${m.name} (+${m.fee}%)` : m.name, value: m.id, emoji: e(m.emoji) })),
});
async function pokaz(i, { key } = {}) {
  if (!key) return i.reply(await produkty.widokKategorii(i.guildId)); // „Chcę Coś Zamówić” z menu ticketów → najpierw wybór z cennika
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return i.reply(ui.notice(TX.gone, 'err'));
  if (!katalog.wolne(p, await katalog.zajete(i.guildId))) return i.reply(ui.notice(zajete(i.guildId), 'err'));
  const metody = metodyDla(i.guildId, p.priceGr);
  if (!metody.length) return i.reply(ui.notice(config.texts.errors.closed, 'err'));
  return i.showModal(ui.modal(`zm:form:${p.key}`, p.name, [...tickets.pola(pytaniaDla(p)), poleMetody(metody)]));
}

// okienko → gotowe zamówienie albo { stop: dlaczego nie }; miejsce zajmujemy na końcu, gdy cała reszta się zgadza
async function przygotuj(i, key) {
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return { stop: TX.gone };
  const m = ustawienia.metoda(i.guildId, ui.wartosc(i, 'method'));
  if (!m) return { stop: '**Wybierz** metodę __płatności__.' };
  const zwolnij = await katalog.zajmij(i.guildId, key);
  if (!zwolnij) return { stop: zajete(i.guildId) };
  return {
    order: { itemKey: p.key, name: p.name, contents: p.info }, answers: tickets.odpowiedzi(i, pytaniaDla(p)),
    product: p.name, method: m.id, baseGr: p.priceGr, priceGr: ustawienia.zProwizja(p.priceGr, m),
    zwolnij,
  };
}
// rozbudowa: bez produktu z cennika i bez ceny na start
const ROZBUDOWA = config.tickets.types.find((t) => t.id === 'rozbudowa');
async function przygotujRozbudowe(i) {
  const m = ustawienia.metoda(i.guildId, ui.wartosc(i, 'method'));
  if (!m) return { stop: '**Wybierz** metodę __płatności__.' };
  const answers = tickets.odpowiedzi(i, ROZBUDOWA.questions);
  // nazwa idzie potem do wzoru legit checka, a tam nawiasy oddzielają kwotę i metodę
  return { answers, product: ui.tnij(`${ROZBUDOWA.label} ${ui.clean(answers[0].value).replace(/[[\]]/g, '')}`.trim(), 100), method: m.id };
}

// ───────────── podpięcie do ticketów ─────────────
const metodaTicketa = (t) => ({ label: 'Metoda Płatności', value: ustawienia.nazwaMetody(t.method) });
const otwarte = (guildId) => (ustawienia.wlaczone(guildId).length ? null : config.texts.errors.closed);
tickets.rejestrujTyp('zamowienie', {
  sprawdz: async (i) => otwarte(i.guildId) || ((await katalog.produkty(i.guildId)).length ? null : TX.none),
  pokaz,
  wiersze: (t) => [{ label: 'Produkt', value: t.order?.name }, { label: 'Zawiera', value: ui.pigulki(t.order?.contents), gotowe: true }, ...t.answers, metodaTicketa(t)],
});
tickets.rejestrujTyp('rozbudowa', {
  sprawdz: (i) => otwarte(i.guildId),
  pokaz: (i) => i.showModal(ui.modal('zm:rozbudowa', ROZBUDOWA.label, [...tickets.pola(ROZBUDOWA.questions), poleMetody(metodyDla(i.guildId))])),
  wiersze: (t) => [...t.answers, metodaTicketa(t)],
});

async function handle(i) {
  const [, akcja, key] = i.customId.split(':');
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'zamowienie', () => przygotuj(i, key));
  if (akcja === 'rozbudowa') return tickets.zalozZFormularza(i, 'rozbudowa', () => przygotujRozbudowe(i));
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle };
