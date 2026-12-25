// ⚔️ AnarchiaShop︲ZAKUP KASKI: formularz (tryb, ile, nick, płatność, zniżka). Bot sam przelicza PLN ↔ kaska po kursie z cennika (z promocją, jak trwa),
// odejmuje wylosowaną zniżkę, pilnuje minimalnej kwoty i wpisuje gotowe zamówienie w ticket.
// Coś nie gra (np. za mała kwota)? Przycisk „Popraw” otwiera formularz z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const kasa = require('../services/kasa.js');
const kody = require('../services/kody.js');
const cennik = require('./cennik.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const NICK = 20; // najdłuższy nick w grze

// ───────────── formularz ─────────────
async function pokaz(i, pre = {}) {
  const [tryby, metody] = [await cennik.dostepne(i.guildId), ustawienia.wlaczone(i.guildId)];
  return i.showModal(
    ui.modal('zk:kasaM', 'Zakup Kaski', [
      { id: 'mode', label: 'Tryb', type: 'select', placeholder: 'Wybierz tryb...', options: tryby.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon), default: p.key === pre.mode || tryby.length === 1 })) },
      { id: 'amount', label: 'Ile Kupujesz? (PLN Albo Kaska)', placeholder: 'np. 50 PLN albo 500k$', value: pre.amount, max: 20 },
      { id: 'nick', label: 'Nick W Grze', placeholder: 'np. Steve', value: pre.nick, min: 2, max: NICK },
      { id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę...', options: metody.map((p) => ({ label: p.fee ? `${p.name} (+${p.fee}%)` : p.name, value: p.id, emoji: e(p.emoji), default: p.id === pre.method })) },
      { id: 'code', label: 'Wylosowana Zniżka (Opcjonalnie)', placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, required: false, max: 20 },
    ]),
  );
}
// odmowa z przyciskiem „Popraw” – klient nie musi wpisywać wszystkiego od nowa
const bezDwukropka = (s) => String(s || '').replace(/:/g, '');
const doPoprawy = (tresc, { mode, method, nick, amount }) =>
  ui.panel({
    title: 'Uwaga',
    blocks: [ui.quote(tresc, e('nie'))],
    rows: [ui.buttons(ui.button(`zk:fix:${mode}:${method}:${bezDwukropka(nick)}:${bezDwukropka(amount)}`.slice(0, 100), 'Popraw', e('olowek')))],
    ephemeral: true,
    color: ui.KOLORY.err,
    footer: 'Zakup Kaski',
  });
// kwota, tryb i kaska → zamówienie; { stop } = powód odmowy (używa tego też „Zmień Ilość” na tickecie)
function policz(p, txt) {
  if (!p) return { stop: '**Tego trybu** już __nie ma__ w cenniku.' };
  const w = kasa.wylicz(p, kasa.parsuj(txt));
  if (!w) return { stop: '**Ilość** wpisz tak: __50 PLN__ albo __500k$__.' };
  if (w.zaMalo) return { stop: `**Minimalna kwota** na tym trybie to ${ui.code(ui.zl(p.minGr))}.` };
  if (w.gr > config.cennik.maxOrder * 100) return { stop: `**Największe** zamówienie to ${ui.code(ui.zl(config.cennik.maxOrder * 100))}.` };
  return { baseGr: w.gr, kasa: w.kasa, product: `${kasa.pelna(w.kasa).replace(/\u00a0/g, ' ')} ${p.name}` };
}
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; zniżka idzie na końcu, gdy cała reszta się zgadza
async function przygotuj(i) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const [mode, method, amount] = [v('mode'), v('method'), v('amount')];
  const nick = ui.clean(v('nick')).slice(0, NICK);
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, { mode, method, nick, amount }) });
  const p = await cennik.aktualny(i.guildId, mode);
  if (p?.soldOut) return { stop: config.texts.cennik.soldOut };
  const w = policz(p, amount);
  if (w.stop) return p ? popraw(w.stop) : w;
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === method); // brak = właściciel właśnie ją wyłączył
  if (!m || nick.length < 2) return popraw('**Uzupełnij** wszystkie __pola__.');
  const malo = ustawienia.zaMalo(w.baseGr, m);
  if (malo) return popraw(malo);
  const wpis = kody.zapis(v('code'));
  const k = wpis ? await kody.uzyj(i.guildId, i.user.id, wpis) : { pct: 0 };
  if (k.stop) return popraw(k.stop);
  const baseGr = kody.poKodzie(w.baseGr, k.pct);
  return {
    order: { priceKey: p.key, mode: p.name, kasa: w.kasa, nick, promoPct: p.promo?.pct || 0, code: k.code || '', codePct: k.pct },
    product: w.product, method: m.id, baseGr, priceGr: ustawienia.zProwizja(baseGr, m),
    cofnij: k.code ? () => kody.zwolnij(i.guildId, i.user.id, k.code) : null, // ticket jednak nie powstał
  };
}

// ───────────── podpięcie do ticketów ─────────────
// wiersze(t) → dane zamówienia w podsumowaniu • wydaj(t) → co sprzedawca ma oddać
const wiersz = (label, value) => ({ label, value });
tickets.rejestrujTyp('zakup', {
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? ((await cennik.dostepne(i.guildId)).length ? null : '**Chwilowo** brak __kaski__ na wszystkich trybach.') : config.texts.errors.closed),
  pokaz,
  policz,
  wiersze: (t) => [wiersz('Tryb', t.order?.mode), wiersz('Otrzymasz', kasa.pelna(t.order?.kasa)), wiersz('Nick W Grze', t.order?.nick), wiersz('Zniżka', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method))],
  wydaj: (t) => [ui.row('Do Wydania', ui.code(`${kasa.pelna(t.order?.kasa)} ${t.order?.mode}`), e('pieniadze')), ui.row('Nick W Grze', ui.code(t.order?.nick), e('konto'))],
  // ticket zamknięty bez zakupu → zniżka wraca do klienta
  poZamknieciu: async (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null),
});

async function handle(i) {
  const [, akcja, mode, method, nick, ...ile] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zakup', { mode, method, nick, amount: ile.join(':') });
  if (akcja === 'kasaM') return tickets.zalozZFormularza(i, 'zakup', () => przygotuj(i));
  return null;
}

module.exports = { name: 'zakup kaski', prefix: 'zk', handle };
