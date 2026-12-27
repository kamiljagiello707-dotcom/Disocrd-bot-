// 🌊 Wymień Kaskę︲WYMIANA: formularz ticketa (kwota, z czego, na co, gdzie wysłać, kod) i wszystko, co ticket wie o wymianie.
// Prowizja, promocja i zniżka są zapisane na tickecie z chwili otwarcia – późniejsza zmiana w Panelu Ownera go nie rusza.
// Zniżka jest zajęta od otwarcia ticketa, a wraca do klienta, gdy ticket zamknie się bez wymiany.
const config = require('../config.js');
const ui = require('../style/ui.js');
const tickets = require('./tickets.js');
const prowizje = require('./prowizje.js');
const kody = require('../services/kody.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.exchange;
const plnTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : ''); // 1250 → „12.50”, 0 → „”

// pre = { z, na, gr } – wpisane już wcześniej (kalkulator, lista prowizji)
async function pokaz(i, pre = {}) {
  const mojKod = (await kody.moje(i.guildId, i.user.id))[0]?.code || '';
  return i.showModal(
    ui.modal('wy:form', TX.title, [
      { id: 'kwota', label: `${TX.amount} (${config.currency})`, placeholder: 'np. 100', value: plnTxt(pre.gr), max: 12 },
      { id: 'z', label: TX.from, type: 'select', placeholder: 'np. BLIK', options: prowizje.wybor(prowizje.zCzego(i.guildId), pre.z) },
      { id: 'na', label: TX.to, type: 'select', placeholder: 'np. LTC', options: prowizje.wybor(ustawienia.wlaczone(i.guildId), pre.na) },
      { id: 'gdzie', label: 'Gdzie Wysłać Kaskę? (Opcjonalnie)', placeholder: 'np. adres LTC albo numer do BLIKA', required: false, max: 200 },
      { id: 'kod', label: TX.code, placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, value: mojKod, required: false, max: 20 },
    ]),
  );
}

async function przygotuj(i) {
  const kwotaGr = ui.grosze(ui.wartosc(i, 'kwota'));
  const zla = prowizje.zlaKwota(kwotaGr);
  if (zla) return { stop: zla };
  const p = await prowizje.sprawdz(i.guildId, ui.wartosc(i, 'z'), ui.wartosc(i, 'na'));
  if (p.stop) return p;
  const wpis = kody.zapis(ui.wartosc(i, 'kod'));
  if (wpis && !p.pct) return { stop: 'Ta wymiana jest **1:1** - zachowaj swój __kod__ na inną!' };
  const kod = wpis ? await kody.uzyj(i.guildId, i.user.id, wpis) : null;
  if (kod?.stop) return kod;
  const cofnij = async () => kod && kody.zwolnij(i.guildId, i.user.id, kod.code);
  const { feeGr, outGr } = ustawienia.policz(i.guildId, { kwotaGr, pct: p.pct, promoPct: p.promoPct, codePct: kod?.pct });
  if (outGr <= 0) {
    await cofnij();
    return { stop: '**Za mała** kwota - prowizja zjadłaby __całość__.' };
  }
  return {
    cofnij,
    product: `${p.z.name} → ${p.na.name}`,
    method: p.z.id,
    priceGr: kwotaGr,
    order: { from: p.z.id, to: p.na.id, pct: p.pct, feeGr, outGr, payout: ui.clean(ui.wartosc(i, 'gdzie')).slice(0, 200), promoPct: p.promoPct, code: kod?.code || '', codePct: kod?.pct || 0 },
  };
}

tickets.rejestrujTyp('wymiana', {
  pokaz,
  sprawdz: (i) => (prowizje.zCzego(i.guildId).length ? null : config.texts.errors.closed),
  // same dane z formularza; „Do Zapłaty” i „Do Wypłaty” dopisuje podsumowanie
  wiersze(t) {
    const o = t.order;
    const taniej = [o.promoPct ? ui.code(`promocja -${o.promoPct}%`) : '', o.code ? ui.code(`${o.code} -${o.codePct}%`) : ''].filter(Boolean).join(' ');
    return [
      { label: 'Z Jakiej Waluty', value: ustawienia.nazwaWaluty(o.from) },
      { label: 'Na Jaką Walutę', value: ustawienia.nazwaWaluty(o.to) },
      { label: 'Prowizja', value: `${ui.code(ui.zl(o.feeGr))}${taniej ? ` ${taniej}` : ''}`, gotowe: true },
      { label: 'Gdzie Wysłać', value: o.payout },
    ];
  },
  // nowa kwota albo prowizja (bez podanej – zostaje ta z ticketa); promocja i zniżka dalej działają
  przelicz(t, gr, pct = t.order.pct) {
    const { feeGr, outGr } = ustawienia.policz(t.guildId, { kwotaGr: gr, pct, promoPct: t.order.promoPct, codePct: t.order.codePct });
    t.order.set({ pct, feeGr: Math.min(feeGr, gr), outGr: Math.max(0, outGr) });
    t.priceGr = gr;
  },
  zlaKwota: prowizje.zlaKwota,
  wydaj: (t) => [ui.row('Do Wypłaty', `${ui.gruby(ui.zl(t.order.outGr))} ${ui.code(ustawienia.nazwaWaluty(t.order.to))}`, e('wyplata')), t.order.payout ? ui.row('Gdzie Wysłać', ui.code(t.order.payout), e('strzalka')) : null],
  poZamknieciu: async (guild, t) => (t.order?.code && !t.realizedAt ? kody.zwolnij(guild.id, t.userId, t.order.code) : null),
});

async function handle(i) {
  const [, akcja, z, na, gr] = i.customId.split(':');
  if (akcja === 'start') return tickets.pokazFormularz(i, 'wymiana', { z, na, gr: Number(gr) || 0 });
  if (akcja === 'form') return tickets.zalozZFormularza(i, 'wymiana', () => przygotuj(i));
  return null;
}

module.exports = { name: 'wymiana', prefix: 'wy', handle };
