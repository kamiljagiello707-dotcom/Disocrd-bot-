// 🍂 LeafCode︲KALKULATORY
// KOSZT PROJEKTU (#kalkulator): klient zaznacza usługi na listach (po jednej na kategorię cennika), a bot od razu podaje sumę z trwającymi promocjami.
// Zaznaczone pozycje siedzą w samej wiadomości, więc kalkulator działa też po restarcie bota. „Zamów wybrane usługi” otwiera gotowy formularz.
// KWOTA Z PROWIZJĄ (#metody-płatności): kwota i metoda → ile wyjdzie do zapłaty.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
const promocje = require('../services/promocje.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.calculator;
const MAX_KWOTA = config.katalog.maxOrder * 100;
const MAX = config.calculator.max; // tyle usług naraz
const LIST = 6; // tyle list (kategorii) mieści się w jednej wiadomości razem z przyciskami

registry.register('calculator', async () =>
  ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'kalkulator')], rows: [ui.buttons(ui.button('kl:koszt', TX.button, e('kalkulator')))], banner: 'calculator', footer: TX.title }),
);

// ───────────── KOSZT PROJEKTU ─────────────
// zaznaczone usługi z list w wiadomości: Map(klucz kategorii → [klucze usług])
function zaznaczone(msg) {
  const out = new Map();
  const przejdz = (c) => {
    const x = c?.toJSON ? c.toJSON() : c?.data ? { ...c.data, components: c.components } : c;
    if (x?.custom_id?.startsWith('kl:w:')) out.set(x.custom_id.split(':')[2], (x.options || []).filter((o) => o.default).map((o) => o.value));
    for (const y of x?.components || []) przejdz(y);
  };
  for (const c of msg?.components || []) przejdz(c);
  return out;
}
async function widok(guildId, wybrane = new Map()) {
  const [kategorie, wszystkie, trwa] = await Promise.all([katalog.kategorie(guildId), katalog.produkty(guildId), promocje.aktywne(guildId)]);
  const listy = kategorie.map((k) => ({ k, lista: wszystkie.filter((p) => p.kategoria.key === k.key).slice(0, 25) })).filter((x) => x.lista.length).slice(0, LIST);
  if (!listy.length) return ui.notice(config.texts.products.none, 'info');
  const cena = (p) => promocje.cena(p, promocje.dla(trwa, p));
  const moje = listy.flatMap(({ k, lista }) => lista.filter((p) => wybrane.get(k.key)?.includes(p.key))).slice(0, MAX);
  const suma = moje.reduce((n, p) => n + cena(p), 0);
  const doWyceny = moje.filter((p) => !p.priceGr).length;
  const blok = moje.length
    ? [
        ...moje.map((p) => ui.li(`**${ui.doslownie(ui.clean(p.name))}** ${ui.code(katalog.cena(cena(p)))}`, e(p.oferta.icon))),
        '',
        suma ? ui.row(TX.sum, ui.code(ui.zl(suma)), e('pieniadze')) : null,
        doWyceny ? ui.row(TX.custom, ui.code(ui.odm(doWyceny, 'usługa', 'usługi', 'usług')), e('kalkulator')) : null,
      ].filter((x) => x !== null).join('\n')
    : ui.cta(TX.pick);
  return ui.panel({
    title: TX.title,
    blocks: [blok],
    rows: [
      ...listy.map(({ k, lista }) =>
        ui.select(`kl:w:${k.key}`, k.name, lista.map((p) => ({ label: `${p.name} (${katalog.cena(cena(p))})`, value: p.key, emoji: e(p.oferta.icon), default: moje.some((x) => x.key === p.key) })), { min: 0, max: Math.min(MAX, lista.length), emoji: e(k.icon) }),
      ),
      ui.buttons(ui.button('kl:zamow', TX.order, e('koszyk'), 'gray', !moje.length), moje.length ? ui.button('kl:czysc', TX.again, e('odswiez')) : null),
    ],
    ephemeral: true,
  });
}
// jedna usługa → jej formularz; kilka → wycena z gotową listą (zespół potwierdza kwotę całości)
async function zamow(i) {
  const klucze = [...zaznaczone(i.message).values()].flat();
  const lista = (await Promise.all(klucze.map((k) => katalog.produkt(i.guildId, k)))).filter(Boolean).slice(0, MAX);
  if (!lista.length) return i.reply(ui.notice(config.texts.products.gone, 'err'));
  const { pokazFormularz } = require('./tickets.js');
  if (lista.length === 1) return pokazFormularz(i, 'zamowienie', { key: lista[0].key });
  const kind = config.portfolio.kinds.find((k) => lista.every((p) => p.kategoria.icon === k.icon))?.id || config.portfolio.kinds.find((k) => k.icon === lista[0].kategoria.icon)?.id;
  return pokazFormularz(i, 'wycena', { kind, desc: `Wybrane usługi:\n${lista.map((p) => `- ${p.name}`).join('\n')}\n` });
}

// ───────────── KWOTA Z PROWIZJĄ ─────────────
const okienko = (guildId) =>
  ui.modal('kl:form', TX.feeTitle, [
    { id: 'kwota', label: `Kwota (${config.currency})`, placeholder: 'np. 50', max: 12 },
    { id: 'method', label: 'Metoda płatności', type: 'select', placeholder: 'Wybierz metodę', options: ustawienia.wlaczone(guildId).map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })) },
  ]);
async function prowizja(i) {
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!gr || gr > MAX_KWOTA) return i.reply(ui.notice(ui.fill(TX.bad, { max: ui.code(ui.zl(MAX_KWOTA)) }), 'err'));
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === ui.wartosc(i, 'method'));
  if (!m) return i.reply(ui.notice(config.texts.order.noMethod, 'err'));
  const malo = ustawienia.zaMalo(gr, m);
  if (malo) return i.reply(ui.notice(malo, 'info'));
  const razem = ustawienia.zProwizja(gr, m);
  const url = ids.channelUrl(i.guildId, 'products');
  return i.reply(
    ui.panel({
      title: TX.feeTitle,
      icon: 'procent',
      blocks: [
        [
          ui.row('Kwota', ui.code(ui.zl(gr)), e('koszyk')),
          ui.row('Metoda płatności', ui.code(m.name), e(m.emoji)),
          razem > gr ? ui.row('Prowizja', ui.code(ui.zl(razem - gr)), e('procent')) : null,
          ui.row('Do zapłaty', ui.code(ui.zl(razem)), e('pieniadze')),
        ].filter(Boolean).join('\n'),
      ],
      rows: [ui.buttons(ui.button('kl:start', TX.again, e('odswiez')), url ? ui.linkButton(url, config.texts.products.title, e('koszyk')) : null)],
      ephemeral: true,
    }),
  );
}

async function handle(i) {
  const [, akcja, key] = i.customId.split(':');
  if (akcja === 'koszt') return i.reply(await widok(i.guildId));
  if (akcja === 'w') {
    const wybrane = zaznaczone(i.message).set(key, i.values);
    return i.update(ui.forEdit(await widok(i.guildId, wybrane)));
  }
  if (akcja === 'czysc') return i.update(ui.forEdit(await widok(i.guildId)));
  if (akcja === 'zamow') return zamow(i);
  if (akcja === 'start') return ustawienia.wlaczone(i.guildId).length ? i.showModal(okienko(i.guildId)) : i.reply(ui.notice(config.texts.errors.closed, 'info'));
  if (akcja === 'form') return prowizja(i);
  return null;
}

module.exports = { name: 'kalkulator', prefix: 'kl', handle };
