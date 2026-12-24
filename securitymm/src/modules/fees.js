// 🛡️ SecurityMm™︲PROWIZJE (#prowizje i /prowizja): przykładowe kwoty z gotową prowizją, metody płatności i kalkulator.
// Kwoty liczą się z progów (config.fees albo Panel Admina → Zmień Prowizje), a po każdej zmianie panel odświeża się sam.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const prowizje = require('../services/prowizje.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.fees;
const D = config.deals;
const zl = (gr) => ui.code(ui.zl(gr));
const PLACI = [{ label: 'Kupujący', value: 'buyer' }, { label: 'Sprzedający', value: 'seller' }, { label: 'Po Połowie', value: 'half' }];

registry.register('fees', async (guild) => {
  const kwoty = config.fees.examples.map((x) => x * 100).filter((gr) => gr >= D.minAmount * 100 && gr <= D.maxAmount * 100);
  const metody = ustawienia.wlaczone(guild.id).map((m) => ui.code(m.name));
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.zaczepka(
        TX, 'procent',
        kwoty.map((gr) => `> ${ui.S(e('umowa'))}Transakcja ${zl(gr)} - prowizja ${zl(prowizje.policz(guild.id, gr))}`).join('\n'),
        metody.length ? `\n${ui.row(TX.methods, metody.join(' '), e('karta'))}` : null,
      ),
    ],
    rows: [ui.buttons(ui.button('fe:calc', TX.button, e('kalkulator')))],
    banner: 'fees',
  });
});

// kwota z okienka albo komendy → gotowa odpowiedź
function wynik(guildId, wpis, feeFrom = 'buyer', metodaId = '') {
  const amountGr = ui.grosze(wpis);
  if (amountGr === null) return ui.notice(`**Kwotę** wpisz samą liczbą, np. ${ui.code('250')} albo ${ui.code('99.99')}.`, 'err', 'Prowizja');
  if (amountGr < D.minAmount * 100 || amountGr > D.maxAmount * 100) return ui.notice(`**Kwota** może wynosić od ${zl(D.minAmount * 100)} do ${zl(D.maxAmount * 100)}.`, 'err', 'Prowizja');
  const w = prowizje.licz(guildId, { amountGr, feeFrom });
  const m = ustawienia.metody(guildId).find((x) => x.id === metodaId);
  const doplata = ustawienia.doplata(w.payInGr, m);
  return ui.panel({
    title: 'Prowizja',
    blocks: [
      [
        ui.row('Prowizja', zl(w.feeGr), e('procent')),
        doplata ? ui.row(`Dopłata ${m.name}`, zl(doplata), e(m.emoji)) : null,
        ui.row('Kupujący Wpłaca', zl(w.payInGr + doplata), e('portfel')),
        ui.row('Sprzedający Dostaje', zl(w.payOutGr), e('wyplata')),
      ].filter(Boolean).join('\n'),
    ],
    ephemeral: true,
  });
}

async function handle(i) {
  if (i.customId === 'fe:calc') {
    const metody = ustawienia.wlaczone(i.guildId);
    return i.showModal(
      ui.modal('fe:calcM', TX.button, [
        { id: 'amount', label: `Kwota (${config.currency})`, placeholder: 'np. 250', max: 12 },
        { id: 'fee', label: 'Kto Pokrywa Prowizję?', type: 'select', options: PLACI.map((p) => ({ ...p, default: p.value === 'buyer' })) },
        metody.length ? { id: 'method', label: 'Metoda Płatności', type: 'select', options: metody.map((m, n) => ({ label: m.name, value: m.id, emoji: e(m.emoji), default: !n })) } : null,
      ]),
    );
  }
  return i.customId === 'fe:calcM' ? i.reply(wynik(i.guildId, ui.wartosc(i, 'amount'), ui.wartosc(i, 'fee') || 'buyer', ui.wartosc(i, 'method'))) : null;
}

module.exports = { name: 'prowizje', prefix: 'fe', handle, wynik, PLACI };
