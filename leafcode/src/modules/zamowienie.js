// 🍂 LeafCode︲ZAMÓWIENIA I WYCENY
// ZAMÓWIENIE: „Zamówienie usługi” na ticketach albo „Zamów” w cenniku → jedno okienko: menu z usługą (z cennika jest już wybrana), pytania z configu
// (config.katalog.pytania), metoda płatności i kod rabatowy → ticket z odpowiedziami i ceną z cennika (z promocją, rabatem i prowizją metody). Ticket od razu zajmuje termin (services/katalog.js → zajmij).
// WYCENA: projekt spoza cennika → developer podaje kwotę w tickecie, a klient wybiera pod nią metodę płatności i od razu dostaje dane do wpłaty.
// Coś się nie zgadza? „Popraw dane” otwiera okienko z tym, co klient już wpisał (odpowiedzi czekają 15 minut).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const kody = require('../services/kody.js');
const promocje = require('../services/promocje.js');
const produkty = require('./produkty.js');
const tickets = require('./tickets.js');
const kolejka = require('./kolejka.js');
const ustawienia = require('../services/ustawienia.js');
const { log } = require('../logs.js');

const { e } = ui;
const K = config.katalog;
const TX = config.texts.products;
const OR = config.texts.order;
const RODZAJE = config.portfolio.kinds;
const zajete = (guildId) => ui.fill(TX.soldLong, { channel: ids.channelMention(guildId, 'restock', '#wolne-terminy') });
const tekst = (i, id) => String(ui.wartosc(i, id) || '').trim();

// ───────────── wpisane dane czekają na poprawkę ─────────────
const CZEKA = 15 * 60 * 1000;
const OKNO = 'zamowienie'; // okienko zamówienia (drugie to „wycena”)
const wpisane = new Map(); // „serwer:osoba:co” → { dane, do }
const zapamietaj = (i, co, dane) => {
  for (const [k, x] of wpisane) if (x.do < Date.now()) wpisane.delete(k);
  wpisane.set(`${i.guildId}:${i.user.id}:${co}`, { dane, do: Date.now() + CZEKA });
};
const poprzednie = (i, co) => {
  const x = wpisane.get(`${i.guildId}:${i.user.id}:${co}`);
  return x && x.do > Date.now() ? x.dane : {};
};
const zapomnij = (i, co) => wpisane.delete(`${i.guildId}:${i.user.id}:${co}`);
// odmowa z przyciskiem „Popraw dane”
const doPoprawy = (tresc, co, footer) =>
  ui.panel({ title: 'Uwaga', blocks: [ui.quote(tresc, e('nie'))], rows: [ui.buttons(ui.button(`zm:fix:${co}`, OR.fix, e('olowek')))], ephemeral: true, color: ui.KOLORY.err, footer });

// ───────────── okienka ─────────────
const poleMetody = (guildId, wybrana) => ({
  id: 'method', label: OR.method, type: 'select', placeholder: 'Wybierz metodę',
  options: ustawienia.wlaczone(guildId).map((m) => ({ label: m.fee ? `${m.name} (+${String(m.fee).replace('.', ',')}%)` : m.name, value: m.id, emoji: e(m.emoji), default: m.id === wybrana })),
});
const MENU = 25; // tyle opcji mieści menu Discorda
// wolne usługi w kolejności z cennika
async function wolneUslugi(guildId) {
  const [kategorie, z] = await Promise.all([katalog.kategorie(guildId), katalog.zajete(guildId)]);
  const pakiety = (await Promise.all(kategorie.map((k) => katalog.dzieci(guildId, k.key)))).flat();
  const klucze = (await Promise.all(pakiety.map((o) => katalog.dzieci(guildId, o.key)))).flat().filter((p) => katalog.wolne(p, z)).map((p) => p.key);
  return (await Promise.all(klucze.map((k) => katalog.produkt(guildId, k)))).filter(Boolean);
}
// cały cennik nie mieści się w jednym menu → najpierw kategoria, potem okienko
async function wyborKategorii(guildId, uslugi) {
  const kategorie = [...new Map(uslugi.map((p) => [p.kategoria.key, p.kategoria])).values()].slice(0, MENU);
  return ui.panel({ title: OR.title, blocks: [ui.cta(TX.cta)], rows: [ui.select('zm:kat', TX.placeholder, kategorie.map((k) => ({ label: k.name, value: k.key, emoji: e(k.icon) })))], ephemeral: true });
}
// key = usługa wybrana już w cenniku, kat = kategoria z wyborKategorii
async function pokazZamowienie(i, { key, kat } = {}) {
  // pakiet hostingu wybrany w cenniku ma swoje okienko (nazwa bota zamiast opisu projektu)
  if (key && katalog.dniHostingu(await katalog.produkt(i.guildId, key))) return tickets.pokazFormularz(i, 'hosting', { key });
  let uslugi = await wolneUslugi(i.guildId);
  const p = uslugi.find((x) => x.key === key);
  if (!uslugi.length || (key && !p)) return i.reply(ui.notice(key && !(await katalog.produkt(i.guildId, key)) ? TX.gone : zajete(i.guildId), 'err'));
  const bylo = poprzednie(i, OKNO);
  if (uslugi.length > MENU) {
    const wKategorii = p?.kategoria.key || kat || uslugi.find((x) => x.key === bylo.usluga)?.kategoria.key;
    if (!wKategorii) return i.reply(await wyborKategorii(i.guildId, uslugi));
    uslugi = uslugi.filter((x) => x.kategoria.key === wKategorii);
    // nawet kategoria jest za duża: z cennika bierzemy pakiet tej usługi, a z ticketów odsyłamy do jej listy
    if (uslugi.length > MENU && !p) return i.reply(await produkty.widok(i.guildId, wKategorii));
    if (uslugi.length > MENU) uslugi = uslugi.filter((x) => x.oferta.key === p.oferta.key);
  }
  const trwa = await promocje.aktywne(i.guildId);
  const wybrana = key || bylo.usluga;
  return i.showModal(
    ui.modal('zm:form', OR.title, [
      {
        id: 'usluga', label: OR.service, type: 'select', placeholder: OR.servicePh,
        options: uslugi.map((x) => ({ label: x.name, description: [katalog.cena(promocje.cena(x, x.priceGr && promocje.dla(trwa, x))), katalog.opis(x.info, x.name).czas].filter(Boolean).join(', '), value: x.key, emoji: e(x.oferta.icon), default: x.key === wybrana })),
      },
      ...K.pytania.map((q) => ({ ...q, value: bylo[q.id] })),
      poleMetody(i.guildId, bylo.method),
      { id: 'code', label: OR.code, placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, value: bylo.code, required: false, max: 20 },
    ]),
  );
}
// pre = { kind, links, desc } – z karty portfolio albo z kalkulatora
async function pokazWycene(i, pre = {}) {
  const bylo = { ...pre, ...poprzednie(i, 'wycena') };
  return i.showModal(
    ui.modal('zm:wycena', OR.quoteTitle, [
      { id: 'kind', label: OR.kind, type: 'select', placeholder: 'Wybierz rodzaj', options: RODZAJE.map((r) => ({ label: r.name, value: r.id, emoji: e(r.icon), default: r.id === bylo.kind })) },
      { id: 'desc', label: OR.desc, style: 'paragraph', placeholder: OR.descPh, value: bylo.desc, min: 5, max: 900 },
      { id: 'deadline', label: OR.deadline, placeholder: OR.deadlinePh, value: bylo.deadline, required: false, max: 80 },
      { id: 'budget', label: OR.budget, placeholder: OR.budgetPh, value: bylo.budget, required: false, max: 80 },
      { id: 'links', label: OR.links, placeholder: OR.linksPh, value: bylo.links, required: false, max: 300 },
    ]),
  );
}

// ───────────── sprawdzenie okienka ─────────────
const odpowiedzi = (i, pytania) => pytania.map((q) => ({ label: q.short || q.label, value: tekst(i, q.id).slice(0, 1000) })).filter((x) => x.value);
// okienko → gotowe zamówienie albo { stop: dlaczego nie }; termin zajmujemy na końcu, gdy cała reszta się zgadza
async function przygotuj(i) {
  const key = tekst(i, 'usluga');
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return { stop: TX.gone };
  const wpis = { usluga: key, method: tekst(i, 'method'), code: kody.zapis(tekst(i, 'code')) };
  zapamietaj(i, OKNO, { ...wpis, ...Object.fromEntries(K.pytania.map((q) => [q.id, tekst(i, q.id)])) });
  const w = await rozlicz(i, p, wpis, OKNO);
  return w.stop ? w : { ...w, answers: odpowiedzi(i, K.pytania) };
}
// usługa z cennika → cena z promocją, rabatem i prowizją metody albo { stop } (wspólne z hostingiem: modules/hosting.js)
async function rozlicz(i, p, wpis, okno) {
  const popraw = (tresc) => ({ stop: doPoprawy(tresc, okno) });
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === wpis.method); // brak = właściciel właśnie ją wyłączył
  if (!m) return popraw(OR.noMethod);
  const { promo, gr: unitGr } = await promocje.wycen(i.guildId, p); // cena z trwającej promocji
  if (promo && wpis.code && !config.promo.withCodes) return popraw(config.texts.promo.code);
  if (unitGr && m.minGr > unitGr) return popraw(ui.fill(OR.minMethod, { method: m.name, min: ui.code(ui.zl(m.minGr)) }));
  const zwolnij = await katalog.zajmij(i.guildId, p.key);
  if (!zwolnij) return { stop: `${OR.taken} ${zajete(i.guildId)}` };
  // kod na samym końcu – użyty przepada, więc cała reszta musi już się zgadzać
  const k = wpis.code ? await kody.uzyj(i.guildId, i.user.id, wpis.code).catch((err) => (zwolnij(), Promise.reject(err))) : { pct: 0 };
  if (k.stop) {
    zwolnij();
    return popraw(k.stop);
  }
  const baseGr = unitGr ? kody.poKodzie(unitGr, k.pct) : 0;
  return {
    order: { itemKey: p.key, name: p.name, contents: p.info, unitGr, code: k.code || '', codePct: k.pct, promo: promo?.name || '', promoPct: promo?.pct || 0, days: katalog.dniHostingu(p) },
    product: p.name, method: m.id, baseGr, priceGr: ustawienia.zProwizja(baseGr, m),
    zwolnij,
    cofnij: k.code ? () => kody.zwolnij(i.guildId, i.user.id, k.code) : null,
  };
}
async function przygotujWycene(i) {
  const v = Object.fromEntries(['kind', 'desc', 'deadline', 'budget', 'links'].map((id) => [id, tekst(i, id)]));
  zapamietaj(i, 'wycena', v);
  const rodzaj = RODZAJE.find((r) => r.id === v.kind);
  if (!rodzaj) return { stop: doPoprawy('**Wybierz** __rodzaj__ projektu.', 'wycena') };
  if (!/[\p{L}\d]/u.test(v.desc)) return { stop: doPoprawy('**Napisz** krótko, co mamy __zrobić__.', 'wycena') };
  return {
    order: { name: rodzaj.name, kind: rodzaj.id },
    answers: [[OR.desc, v.desc], [OR.deadline, v.deadline], [OR.budget, v.budget], [OR.links, v.links]].map(([label, value]) => ({ label, value })).filter((x) => x.value),
    product: rodzaj.name,
  };
}
async function zaloz(i, typ, co, fn) {
  const w = await tickets.zalozZFormularza(i, typ, fn);
  if (w) zapomnij(i, co);
  return w;
}

// ───────────── podpięcie do ticketów ─────────────
const wiersz = (label, value) => ({ label, value });
const metodaTicketa = (t) => wiersz(OR.method, t.method && ustawienia.nazwaMetody(t.method));
const otwarte = (guildId) => (ustawienia.wlaczone(guildId).length ? null : config.texts.errors.closed);
const opis = (t) => {
  const { czas, zawiera } = katalog.opis(t.order?.contents, t.order?.name);
  return [wiersz(/^do\s/i.test(czas) ? 'Czas realizacji' : 'Okres', czas), { label: 'Zakres', value: zawiera && ui.pigulki(zawiera), gotowe: true }];
};
const znizki = (t) => [wiersz('Promocja', t.order?.promoPct ? `${t.order.promo} (-${t.order.promoPct}%)` : ''), wiersz('Kod rabatowy', t.order?.code && `${t.order.code} (-${t.order.codePct}%)`)];
// kwota od developera → kwota do zapłaty (przy wycenie indywidualnej kod rabatowy klienta odlicza się sam)
const cena = (t, gr) => {
  if (!t.order || t.order.unitGr) return gr;
  t.order.fullGr = gr;
  return kody.poKodzie(gr, t.order.codePct);
};
// ticket zamknięty bez realizacji → kod rabatowy wraca do klienta
const oddajKod = (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null);
tickets.rejestrujTyp('zamowienie', {
  sprawdz: async (i) => otwarte(i.guildId) || ((await katalog.produkty(i.guildId)).length ? null : TX.none),
  pokaz: pokazZamowienie,
  cena,
  dopisek: (guild) => kolejka.dopisek(guild),
  wiersze: (t) => [wiersz('Usługa', t.order?.name), ...opis(t), ...t.answers, ...znizki(t), metodaTicketa(t)],
  poZamknieciu: oddajKod,
});
tickets.rejestrujTyp('wycena', {
  sprawdz: (i) => otwarte(i.guildId),
  pokaz: pokazWycene,
  cena,
  wiersze: (t) => [wiersz(OR.kind, t.order?.name), ...t.answers, metodaTicketa(t)],
});

// ───────────── KWOTA WYCENY → KLIENT WYBIERA METODĘ PŁATNOŚCI ─────────────
const metodyDla = (guildId, gr) => ustawienia.wlaczone(guildId).filter((m) => !ustawienia.zaMalo(gr, m));
function kartaWyceny(t) {
  const metody = metodyDla(t.guildId, t.baseGr);
  return ui.info(
    [ui.row('Projekt', ui.code(t.product), e('folder')), ui.row('Kwota', ui.code(ui.zl(t.baseGr)), e('pieniadze')), '', ui.cta(OR.accept)],
    {
      title: OR.ready,
      rows: [ui.select('zm:met', 'Wybierz metodę płatności', metody.map((m) => ({ label: m.name, description: `Do zapłaty: ${ui.zl(ustawienia.zProwizja(t.baseGr, m))}`, value: m.id, emoji: e(m.emoji) })))],
      top: `<@${t.userId}>`, mentions: { users: [t.userId] },
    },
  );
}
// (jedna karta naraz – zmiana kwoty podmienia poprzednią; miejsce to samo, w którym wiszą potem dane do płatności)
async function wyslijWycene(ch, t) {
  const stara = t.payMsgId && (await ch.messages.fetch(t.payMsgId).catch(() => null));
  const msg = await ch.send(kartaWyceny(t));
  if (stara) await stara.delete().catch(() => {});
  t.set({ payMsgId: msg.id, payField: '', payBy: null });
  await t.save();
  return msg;
}
async function wybranaMetoda(i) {
  const t = await tickets.zKanalu(i.channelId);
  const ODMOWA = (tresc) => i.reply(ui.notice(tresc, 'err'));
  if (!t || t.realizedAt || !t.baseGr) return ODMOWA(config.texts.errors.old);
  if (i.user.id !== t.userId) return ODMOWA('**Metodę płatności** wybiera tylko __klient__.');
  const m = metodyDla(i.guildId, t.baseGr).find((x) => x.id === i.values[0]);
  if (!m) return ODMOWA(OR.noMethod);
  await i.deferUpdate();
  t.set({ method: m.id, priceGr: ustawienia.zProwizja(t.baseGr, m), lastUserAt: new Date() });
  await t.save();
  await tickets.odswiezPodsumowanie(i.guild, t);
  kolejka.odswiez(i.guild);
  const wiersze = [ui.row('Do zapłaty', ui.code(ui.zl(t.priceGr)), e('pieniadze')), ui.row(OR.method, ui.code(m.name), e(m.emoji))];
  // karta znika, a na jej miejsce wchodzą dane do płatności; nikt jeszcze nie prowadzi ticketa → dane przyjdą po przejęciu
  await i.editReply(ui.forEdit(ui.info(wiersze, { title: OR.accepted })));
  if (t.claimedBy) await tickets.wyslijDane(i.channel, t, t.claimedBy);
  return log(i.guild, 'tickety', OR.accepted, [ui.row('Klient', `<@${t.userId}>`, e('osoba')), ...wiersze, ui.row('ID ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
}

async function handle(i) {
  const [, akcja, co] = i.customId.split(':');
  if (akcja === 'fix') return tickets.pokazFormularz(i, ['wycena', 'hosting'].includes(co) ? co : OKNO);
  if (akcja === 'kat') return tickets.pokazFormularz(i, OKNO, { kat: i.values[0] });
  if (akcja === 'form') return zaloz(i, OKNO, OKNO, () => przygotuj(i));
  if (akcja === 'wycena') return zaloz(i, 'wycena', 'wycena', () => przygotujWycene(i));
  if (akcja === 'met') return wybranaMetoda(i);
  return null;
}

module.exports = { name: 'zamówienia', prefix: 'zm', handle, wyslijWycene, wiersz, metodaTicketa, znizki, oddajKod, poleMetody, rozlicz, zaloz, zapamietaj, poprzednie };
