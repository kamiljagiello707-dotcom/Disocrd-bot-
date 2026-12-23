// 💧 Anatrade™︲ZAKUPY: formularz kaski (tryb, ile, nick, płatność) i formularz rzeczy z ceną, np. CFG (pozycje, płatność).
// Bot sam przelicza PLN ↔ kaska po kursie z cennika (z promocją, jak trwa), odejmuje kod rabatowy, pilnuje minimalnej kwoty i wpisuje gotowe zamówienie w ticket.
// Coś nie gra (np. za mała kwota)? Przycisk „Popraw” otwiera formularz z tym, co klient już wpisał – dane siedzą w przycisku, więc działa też po restarcie.
const path = require('path');
const { FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const kasa = require('../services/kasa.js');
const kody = require('../services/kody.js');
const cennik = require('./cennik.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');
const { bezOgonkow } = require('../style/symbols.js');

const { e } = ui;
const NICK = 20; // najdłuższy nick w grze
const metody = (guildId, wybrana) => ({ id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę...', options: ustawienia.wlaczone(guildId).map((p) => ({ label: p.fee ? `${p.name} (+${p.fee}%)` : p.name, value: p.id, emoji: e(p.emoji), default: p.id === wybrana })) });
const wybranaMetoda = (guildId, id) => ustawienia.wlaczone(guildId).find((p) => p.id === id) || null; // null = właściciel właśnie ją wyłączył
const wiersz = (label, value) => ({ label, value });
const poleKodu = (value) => ({ id: 'code', label: 'Kod Rabatowy (Opcjonalnie)', placeholder: 'np. ANA-7KQ2XM', required: false, value, max: 20 });
// kod na końcu, gdy cała reszta się zgadza → cena po kodzie + co zrobić, gdy ticket jednak nie powstanie; { stop } = zły kod
async function zKodem(i, baseGr) {
  const wpis = kody.zapis(ui.wartosc(i, 'code'));
  if (!wpis) return { baseGr, zapis: {} };
  const k = await kody.uzyj(i.guildId, i.user.id, wpis);
  if (k.stop) return k;
  return { baseGr: kody.poKodzie(baseGr, k.pct), zapis: { code: k.code, codePct: k.pct }, cofnij: () => kody.zwolnij(i.guildId, i.user.id, k.code) };
}
// ticket zamknięty bez zakupu → kod wraca do klienta
const oddajKod = async (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null);
const wierszKodu = (t) => wiersz('Kod Rabatowy', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`);

// ───────────── KASKA ─────────────
const tryby = (guildId) => cennik.dostepne(guildId, 'kurs');
async function pokazKase(i, pre = {}) {
  const lista = await tryby(i.guildId);
  return i.showModal(
    ui.modal('zk:kasaM', 'Zakup Kaski', [
      { id: 'mode', label: 'Tryb', type: 'select', placeholder: 'Wybierz tryb...', options: lista.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon), default: p.key === pre.mode })) },
      { id: 'amount', label: 'Ile Kupujesz? (PLN Albo Kaska)', placeholder: 'np. 50 PLN albo 500k$', value: pre.amount, max: 20 },
      { id: 'nick', label: 'Nick W Grze', placeholder: 'np. Steve', value: pre.nick, min: 2, max: NICK },
      metody(i.guildId, pre.method),
      poleKodu(pre.code),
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
  if (!p || p.kind !== 'kurs') return { stop: '**Tego trybu** już __nie ma__ w cenniku.' };
  const w = kasa.wylicz(p, kasa.parsuj(txt));
  if (!w) return { stop: '**Ilość** wpisz tak: __50 PLN__ albo __500k$__.' };
  if (w.zaMalo) return { stop: `**Minimalna kwota** na tym trybie to ${ui.code(ui.zl(p.minGr))}.` };
  if (w.gr > config.cennik.maxOrder * 100) return { stop: `**Największe** zamówienie to ${ui.code(ui.zl(config.cennik.maxOrder * 100))}.` };
  return { baseGr: w.gr, kasa: w.kasa, product: `${kasa.pelna(w.kasa).replace(/\u00a0/g, ' ')} ${p.name}` };
}
async function przygotujKase(i) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const [mode, method, amount] = [v('mode'), v('method'), v('amount')];
  const nick = ui.clean(v('nick')).slice(0, NICK);
  const p = await cennik.aktualny(i.guildId, mode);
  if (p?.soldOut) return { stop: config.texts.cennik.soldOut };
  const w = policz(p, amount);
  if (w.stop) return { stop: p ? doPoprawy(w.stop, { mode, method, nick, amount }) : w.stop };
  const m = wybranaMetoda(i.guildId, method);
  if (!m || nick.length < 2) return { stop: doPoprawy('**Uzupełnij** wszystkie __pola__.', { mode, method, nick, amount }) };
  const k = await zKodem(i, w.baseGr);
  if (k.stop) return { stop: doPoprawy(k.stop, { mode, method, nick, amount }) };
  return { order: { priceKey: p.key, mode: p.name, kasa: w.kasa, nick, promoPct: p.promo?.pct || 0, ...k.zapis }, product: w.product, method: m.id, baseGr: k.baseGr, priceGr: ustawienia.zProwizja(k.baseGr, m), cofnij: k.cofnij };
}

// ───────────── RZECZY Z CENĄ (CFG) ─────────────
async function pozycje(guildId) {
  const listy = await cennik.dostepne(guildId, 'lista');
  return listy.flatMap((p) => p.items.map((x) => ({ ...x, key: p.key, lista: p.name, icon: p.icon, promoPct: p.promo?.pct || 0 })));
}
async function pokazListe(i) {
  const lista = await pozycje(i.guildId);
  return i.showModal(
    ui.modal('zk:listaM', 'Zakup CFG', [
      { id: 'items', label: 'Co Kupujesz?', type: 'select', placeholder: 'Wybierz z listy...', maxValues: 4, options: lista.map((x) => ({ label: `${x.name} - ${ui.zl(x.priceGr)}`, value: `${x.key}|${x.name}`, emoji: e(x.icon) })) },
      metody(i.guildId),
      poleKodu(),
    ]),
  );
}
async function przygotujListe(i) {
  const wybrane = [].concat(ui.wartosc(i, 'items') || []);
  const lista = await pozycje(i.guildId);
  const items = wybrane.map((v) => lista.find((x) => `${x.key}|${x.name}` === v));
  if (!items.length || items.some((x) => !x)) return { stop: '**Cennik** właśnie się __zmienił__. Wybierz jeszcze raz.' };
  const m = wybranaMetoda(i.guildId, ui.wartosc(i, 'method'));
  if (!m) return { stop: '**Wybierz** metodę __płatności__.' };
  const k = await zKodem(i, items.reduce((n, x) => n + x.priceGr, 0));
  if (k.stop) return k;
  const order = { priceKey: items[0].key, mode: items[0].lista, items: items.map((x) => ({ name: x.name, priceGr: x.priceGr })), promoPct: Math.max(...items.map((x) => x.promoPct)), ...k.zapis };
  return { order, product: ui.tnij(items.map((x) => x.name).join(', '), 200), method: m.id, baseGr: k.baseGr, priceGr: ustawienia.zProwizja(k.baseGr, m), cofnij: k.cofnij };
}
// pliki z okienka „Wyślij CFG” → ticket i PV klienta (kanał znika po zamknięciu, na PV zostają na zawsze)
async function wyslijPliki(guild, ch, t, pliki) {
  if (!pliki.length) return;
  const zajete = new Set([path.basename(config.banners.cfg || '')]); // baner leci w tej samej wiadomości – dwa pliki nie mogą mieć jednej nazwy
  const files = pliki.map((p) => {
    const czysta = bezOgonkow(p.name || 'plik').replace(/[^\w.-]+/g, '_').replace(/^\.+/, '').slice(-80) || 'plik';
    let name = czysta;
    for (let n = 2; zajete.has(name.toLowerCase()); n += 1) name = `${n}_${czysta}`;
    zajete.add(name.toLowerCase());
    return { attachment: p.url, name };
  });
  const karta = () => {
    const p = ui.panel({ title: 'Twoje CFG', blocks: [[ui.quote('**Trzymaj** swoje pliki i __zapisz je__ u siebie!', e('folder')), '', ui.row('Kupione', ui.code(t.product), e('koszyk'))].join('\n')], banner: 'cfg', footer: 'Zakup CFG', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, after: files.map((f) => new FileBuilder().setURL(`attachment://${f.name}`)) });
    p.files = [...(p.files || []), ...files];
    return p;
  };
  await ch.send(karta());
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(karta()).catch(() => {});
}

// ───────────── podpięcie do ticketów ─────────────
// wiersze(t) → dane zamówienia w podsumowaniu • wydaj(t) → co sprzedawca ma oddać • lcKarta(t) → produkt i ilość na karcie legit check
const brakMetod = (guildId) => (ustawienia.wlaczone(guildId).length ? null : config.texts.errors.closed);
// „525k$”, a gdy skrót byłby niedokładny – pełna kwota
const ilosc = (kwota) => {
  const krotko = kasa.krotka(kwota);
  return kasa.parsuj(krotko)?.kasa === kwota ? krotko : kasa.pelna(kwota).replace(/\u00a0/g, ' ');
};
tickets.rejestrujTyp('zakup', {
  sprawdz: async (i) => brakMetod(i.guildId) || ((await tryby(i.guildId)).length ? null : '**Chwilowo** brak __kaski__ na wszystkich trybach.'),
  pokaz: pokazKase,
  policz,
  akcja: () => 'Kaska Wydana',
  wiersze: (t) => [wiersz('Tryb', t.order?.mode), wiersz('Otrzymasz', kasa.pelna(t.order?.kasa)), wiersz('Nick W Grze', t.order?.nick), wierszKodu(t), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method))],
  poZamknieciu: oddajKod,
  wydaj: (t) => [ui.row('Do Wydania', ui.code(`${kasa.pelna(t.order?.kasa)} ${t.order?.mode}`), e('koszyk')), ui.row('Nick W Grze', ui.code(t.order?.nick), e('konto'))],
  lcKarta: (t) => ({ product: t.order?.mode || t.product, qty: t.order?.kasa ? ilosc(t.order.kasa) : '' }),
  zdanie: '**Kaska** jest już u __Ciebie__, dzięki za **zakup**!',
});
tickets.rejestrujTyp('cfg', {
  sprawdz: async (i) => brakMetod(i.guildId) || ((await pozycje(i.guildId)).length ? null : config.texts.cennik.soldOutList),
  pokaz: pokazListe,
  akcja: () => 'Wyślij CFG',
  plik: 'Pliki CFG (Opcjonalnie)',
  wyslijPliki,
  // jedna rzecz = sama nazwa (cena jest w „Do Zapłaty”), kilka = każda ze swoją ceną
  wiersze: (t) => [...(t.order?.items?.length > 1 ? t.order.items.map((x) => wiersz(x.name, ui.zl(x.priceGr))) : [wiersz('Kupujesz', t.product)]), wierszKodu(t), wiersz('Metoda Płatności', ustawienia.nazwaMetody(t.method))],
  poZamknieciu: oddajKod,
  wydaj: (t) => [ui.row('Do Wydania', ui.code(t.product), e('koszyk'))],
  lcKarta: (t) => ({ product: t.product, qty: String(t.order?.items?.length || 1) }),
  zdanie: '**CFG** jest już u __Ciebie__, dzięki za **zakup**!',
});

async function handle(i) {
  const [, akcja, mode, method, nick, ...ile] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, 'zakup', { mode, method, nick, amount: ile.join(':') });
  if (akcja === 'cfg') return tickets.pokazFormularz(i, 'cfg');
  if (akcja === 'kasaM') return tickets.zalozZFormularza(i, 'zakup', () => przygotujKase(i));
  if (akcja === 'listaM') return tickets.zalozZFormularza(i, 'cfg', () => przygotujListe(i));
  return null;
}

module.exports = { name: 'zakupy', prefix: 'zk', handle, policz };
