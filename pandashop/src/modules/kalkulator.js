// 🐼 PandaShop︲KALKULATOR: wybierasz tryb (albo „Wszystkie Tryby”), wpisujesz złotówki ALBO kasę w grze – bot liczy po progach
// w obie strony: „50” → ile kasy wpadnie • „500k” → ile zapłacisz. Pod wynikiem „Kup Teraz” otwiera gotowy formularz zakupu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const cennik = require('./cennik.js');

const { e } = ui;
const T = () => config.texts.calc;
const WSZYSTKIE = '*';

async function panelKalkulatora(guild) {
  const tryby = await cennik.lista(guild.id);
  const opcje = tryby.map((t) => ({ label: t.name, value: t.key, emoji: e('dolar') }));
  if (tryby.length > 1) opcje.push({ label: 'Wszystkie Tryby', value: WSZYSTKIE, emoji: e('calc') });
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(T().body, e('calc')), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.select('kl:tryb', T().placeholder, opcje)],
    banner: 'kalkulator',
    footer: 'Kalkulator',
  });
}
registry.register('calc', panelKalkulatora);

const okno = (key, nazwa) =>
  ui.modal(`kl:licz:${key}`, `Kalkulator - ${nazwa}`.slice(0, 45), [
    { id: 'ile', label: 'Ile Złotych Albo Ile Kasy?', placeholder: 'np. 50 (= 50 zł) albo 500k / 1.5kk (kasa)', max: 20 },
  ]);

// „50.00 PLN” / „600 000$”
const plnTxt = (gr) => ui.zl(gr);

function wynikJeden(t, wejscie) {
  const w = kasa.wylicz(t, wejscie);
  const linie = [
    ui.row('Tryb', ui.code(t.name)),
    ui.row('Płacisz', ui.code(plnTxt(w.gr))),
    ui.row('Otrzymasz', ui.code(kasa.pelna(w.kasa, t.currency))),
    ui.row('Kurs', ui.code(`${kasa.pelna(w.kurs, t.currency)} za 1 PLN`)),
  ];
  const dopiski = [];
  if (t.soldOut) dopiski.push(ui.cta(`**Chwilowo** brak kaski na tym __trybie__ - zajrzyj **niedługo**!`, e('ban')));
  else if (w.ponizejMin) {
    const minGr = kasa.minGr(t);
    dopiski.push(ui.cta(`**Minimalne** zamówienie to __${plnTxt(minGr)}__ - za tyle wpadnie Ci **${kasa.pelna(kasa.zaGrosze(t, minGr), t.currency)}**!`, e('warn')));
  } else {
    const nast = kasa.progi(t).find((x) => Math.round(x.od * 100) > w.gr);
    if (nast) dopiski.push(ui.cta(`**Dorzuć** __${plnTxt(Math.round(nast.od * 100) - w.gr)}__, a złapiesz lepszy kurs **${kasa.pelna(nast.kurs, t.currency)}** za 1 PLN!`));
  }
  const kup = !t.soldOut && !w.ponizejMin;
  return { tresc: [linie.join('\n'), ...(dopiski.length ? ['', ...dopiski] : [])].join('\n'), kup };
}

function wynikWszystkie(tryby, wejscie) {
  const naglowek = wejscie.typ === 'pln' ? ui.row('Płacisz', ui.code(plnTxt(wejscie.gr))) : ui.row('Chcesz Kupić', ui.code(kasa.pelna(wejscie.kasa)));
  const linie = tryby.map((t) => {
    if (t.soldOut) return ui.li(`**${t.name}:** ${ui.code('Brak Kaski')}`);
    const w = kasa.wylicz(t, wejscie.typ === 'pln' ? wejscie : { typ: 'kasa', kasa: wejscie.kasa });
    const wartosc = wejscie.typ === 'pln' ? kasa.pelna(w.kasa, t.currency) : plnTxt(w.gr);
    return ui.li(`**${t.name}:** ${ui.code(wartosc)}${w.ponizejMin ? ` ${ui.code(`min. ${ui.kwota(t.min)}`)}` : ''}`);
  });
  return [naglowek, '', ...linie].join('\n');
}

async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (akcja === 'tryb') {
    const key = i.values?.[0];
    const t = key !== WSZYSTKIE && (await cennik.jeden(i.guild.id, key));
    if (key !== WSZYSTKIE && !t) {
      await i.reply(ui.notice('Tego trybu **już nie ma** w cenniku - wybierz inny.', 'err'));
      return registry.reset(i, 'calc');
    }
    await i.showModal(okno(key, t ? t.name : 'Wszystkie Tryby'));
    return registry.reset(i, 'calc');
  }
  if (akcja === 'licz') {
    const wejscie = kasa.parsuj(ui.wartosc(i, 'ile'));
    if (!wejscie) return i.reply(ui.notice('Ups, coś tu nie gra - wpisz np. `50` (złotówki) albo `500k` / `1.5kk` (kasa w grze).', 'err'));
    if (arg === WSZYSTKIE) {
      const tryby = await cennik.lista(i.guild.id);
      if (!tryby.length) return i.reply(ui.notice('Cennik jest **jeszcze pusty**!', 'err'));
      return i.reply(ui.panel({ title: 'Kalkulator', blocks: [wynikWszystkie(tryby, wejscie)], ephemeral: true, footer: 'Kalkulator' }));
    }
    const t = await cennik.jeden(i.guild.id, arg);
    if (!t) return i.reply(ui.notice('Tego trybu **już nie ma** w cenniku.', 'err'));
    const { tresc, kup } = wynikJeden(t, wejscie);
    const ile = wejscie.typ === 'pln' ? `p${wejscie.gr}` : `k${wejscie.kasa}`;
    return i.reply(
      ui.panel({
        title: 'Kalkulator',
        blocks: [tresc],
        rows: kup ? [ui.buttons(ui.button(`tk:kup:${t.key}:${ile}`, 'Kup Teraz', e('cart'), 'green'))] : [],
        ephemeral: true,
        footer: 'Kalkulator',
      }),
    );
  }
  return null;
}

module.exports = { name: 'kalkulator', prefix: 'kl', handle };
