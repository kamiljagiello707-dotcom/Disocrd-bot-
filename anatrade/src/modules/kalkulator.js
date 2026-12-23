// 🧨 Anatrade™︲KALKULATOR (#kalkulator i /kalkulator): tryb → złotówki albo kaska → ile płacisz i ile dostajesz (po aktualnym kursie, z promocją).
// „Wszystkie Tryby” pokazuje to samo na każdym trybie naraz. „Kup Teraz” otwiera formularz zakupu z gotowym trybem i kwotą.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const cennik = require('./cennik.js');
const kasa = require('../services/kasa.js');

const { e } = ui;
const WSZYSTKIE = '*';
const ODP = (tresc, rodzaj = 'err') => ui.notice(tresc, rodzaj, 'Kalkulator');

registry.register('calc', async (guild) => {
  const tx = config.texts.calc;
  const lista = (await cennik.lista(guild.id, { kind: 'kurs' })).filter((p) => p.tiers.length).slice(0, 24);
  const opcje = lista.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) }));
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'kalkulator')],
    rows: [ui.select('kl:tryb', tx.placeholder, lista.length > 1 ? [{ label: 'Wszystkie Tryby', value: WSZYSTKIE, emoji: e('metki') }, ...opcje] : opcje)],
    banner: 'calc',
    footer: 'Kalkulator',
  });
});

const wynik = (linie, przycisk) => ui.panel({ title: 'Kalkulator', blocks: [linie.filter(Boolean).join('\n')], rows: przycisk ? [ui.buttons(przycisk)] : [], ephemeral: true });
async function policz(guildId, key, txt) {
  const w = kasa.parsuj(txt);
  if (!w) return ODP('**Ilość** wpisz tak: __50 PLN__ albo __500k$__.');
  const zl = w.typ === 'pln';
  if (key === WSZYSTKIE) {
    const lista = await cennik.dostepne(guildId, 'kurs');
    if (!lista.length) return ODP('**Chwilowo** brak __kaski__ na wszystkich trybach.', 'info');
    const wiersze = lista.map((p) => {
      const x = kasa.wylicz(p, w);
      return { p, x, linia: ui.row(p.name, ui.code(zl ? kasa.pelna(x.kasa) : ui.zl(x.gr)), e(p.icon)) };
    });
    // najkorzystniejszy tryb na górze
    wiersze.sort((a, b) => (zl ? b.x.kasa - a.x.kasa : a.x.gr - b.x.gr));
    return wynik([ui.row(zl ? 'Płacisz' : 'Kupujesz', ui.code(zl ? ui.zl(w.gr) : kasa.pelna(w.kasa)), e('pieniadze')), '', ...wiersze.map((x) => x.linia)].map((x) => x || ' '));
  }
  const p = await cennik.aktualny(guildId, key);
  const x = p && kasa.wylicz(p, w);
  if (!x) return ODP('**Tego trybu** już __nie ma__ w cenniku.');
  const lepszy = kasa.progi(p).find((t) => t.odGr > x.gr && t.kurs > x.kurs);
  return wynik(
    [
      ui.row('Tryb', ui.code(p.name), e(p.icon)),
      ui.row('Płacisz', ui.code(ui.zl(x.gr)), e('pieniadze')),
      ui.row('Otrzymasz', ui.code(kasa.pelna(x.kasa)), e('worek')),
      x.zaMalo ? ui.row('Najmniejsze Zamówienie', ui.code(ui.zl(p.minGr)), e('uwaga')) : lepszy ? ui.row('Lepszy Kurs Od', ui.code(ui.zl(lepszy.odGr)), e('procent')) : null,
      p.soldOut ? ui.row('Kaska', ui.code('Chwilowo Brak'), e('nie')) : null,
    ],
    p.soldOut || x.zaMalo ? null : ui.button(`zk:fix:${p.key}:::${String(txt).replace(/:/g, '').trim()}`.slice(0, 100), 'Kup Teraz', e('koszyk')),
  );
}

async function handle(i) {
  const [, akcja, key] = i.customId.split(':');
  if (akcja === 'tryb') {
    await i.showModal(ui.modal(`kl:licz:${i.values[0]}`, 'Kalkulator', [{ id: 'ile', label: 'Ile? (PLN Albo Kaska)', placeholder: 'np. 50 PLN albo 500k$', max: 20 }]));
    return registry.reset(i, 'calc');
  }
  if (akcja === 'licz') return i.reply(await policz(i.guildId, key, ui.wartosc(i, 'ile')));
  return null;
}

module.exports = { name: 'kalkulator', prefix: 'kl', handle, policz, WSZYSTKIE };
