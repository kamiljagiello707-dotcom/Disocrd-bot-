// 🐒 JungleExchange︲PROWIZJE (#prowizje): menu z walutami → prywatna lista „BLIK → LTC - Prowizja wynosi: 6%” i KALKULATOR (#oblicz-prowizję):
// „Ile dostanę?” (wpisujesz, ile wysyłasz) albo „Ile muszę wysłać?” (wpisujesz, ile chcesz dostać), kwota w PLN albo w obcej walucie (kurs NBP)
// → wynik z przyciskiem, który od razu otwiera ticket.
// Prowizje i waluty zmienia Panel Ownera – panel, kalkulator i nowe tickety biorą je zawsze z services/ustawienia.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const promocje = require('./promos.js');
const kursy = require('../services/kursy.js');

const { e } = ui;
const TF = config.texts.fees;
const TC = config.texts.calc;
const TE = config.texts.exchange;
const BLEDY = config.texts.errors;
const MAX = config.wymiana.max * 100;
const pct = (n) => ui.gruby(ustawienia.pctTxt(n));

// ───────────── PANELE ─────────────
registry.register('fees', async (guild) =>
  ui.panel({
    title: TF.title,
    blocks: [ui.zaczepka(TF, 'procent')],
    rows: [ui.select('pf:z', TF.placeholder, zCzego(guild.id).map((w) => ({ label: w.name, description: ui.fill(TF.option, { name: w.name }), value: w.id, emoji: e(w.emoji) })))],
    banner: 'fees',
    footer: TF.title,
  }),
);
registry.register('calc', async () =>
  ui.panel({
    title: TC.title,
    blocks: [ui.zaczepka(TC, 'kalkulator')],
    rows: [ui.select('pf:licz', TC.placeholder, [{ label: TC.get, description: TC.getText, value: 'get', emoji: e('wyplata') }, { label: TC.give, description: TC.giveText, value: 'give', emoji: e('wplata') }])],
    banner: 'calc',
    footer: TC.title,
  }),
);
// waluty, z których da się coś wymienić
const zCzego = (guildId) => ustawienia.wlaczone(guildId).filter((w) => ustawienia.wymiany(guildId, w.id).length);
// i takie, które da się dostać (PSC, Vinted czy wpłatomat można tylko wysłać)
const naCo = (guildId) => {
  const lista = zCzego(guildId).flatMap((w) => ustawienia.wymiany(guildId, w.id).map((x) => x.waluta.id));
  return ustawienia.wlaczone(guildId).filter((w) => lista.includes(w.id));
};
const wybor = (lista, wybrana) => lista.map((w) => ({ label: w.name, value: w.id, emoji: e(w.emoji), default: w.id === wybrana }));

// ───────────── LISTA PROWIZJI ─────────────
async function lista(guildId, id) {
  const z = ustawienia.wlaczone(guildId).find((w) => w.id === id); // w starym menu może jeszcze wisieć wyłączona waluta
  const pary = z ? ustawienia.wymiany(guildId, z.id) : [];
  if (!pary.length) return ui.notice(ui.fill(BLEDY.offCurrency, { name: ustawienia.waluta(id)?.name || 'To' }), 'info');
  const promo = await promocje.dla(guildId, z.id);
  const min = ustawienia.wez(guildId, 'minFeeGr');
  const wiersz = ({ waluta, pct: p }) => ui.linia(e(waluta.emoji), ui.fill(p ? TF.row : TF.free, { from: z.name, to: waluta.name, pct: pct(p) }));
  return ui.panel({
    title: `${TF.title} ${z.name}`,
    blocks: [
      pary.map(wiersz).join('\n'),
      'sep',
      [
        promo ? ui.linia(e('procent'), ui.fill(TF.promo, { pct: ui.code(`${promo.pct}%`), when: ui.ts(promo.endAt) })) : null,
        min && pary.some((x) => x.pct) ? ui.cta(ui.fill(TF.min, { min: ui.zl(min) }), e('info')) : null,
      ].filter(Boolean).join('\n') || ui.cta(TF.none, e('info')),
    ],
    rows: [ui.buttons(ui.button(`pf:oblicz:${z.id}`, TF.calc, e('kalkulator')), ui.button(`wy:start:${z.id}`, TC.make, e('wymiana')))],
    ephemeral: true,
    footer: TF.title,
  });
}

// ───────────── KALKULATOR ─────────────
// tryb: get = wpisujesz, ile wysyłasz • give = wpisujesz, ile chcesz dostać
function okienko(guildId, tryb, zId) {
  return ui.modal(`pf:wynik:${tryb}`, TC.modal, [
    { id: 'kwota', label: tryb === 'get' ? TC.amountGet : TC.amountGive, description: TC.amountHint, placeholder: 'np. 100.00', max: 12 },
    { id: 'waluta', label: TC.money, description: TC.moneyHint, type: 'select', options: [{ label: TC.pln, value: config.currency, emoji: e('pieniadze'), default: true }, ...kursy.waluty.map((w) => ({ label: w.name, value: w.id, emoji: e('bank') }))] },
    { id: 'z', label: TE.from, type: 'select', placeholder: 'np. BLIK', options: wybor(zCzego(guildId), zId) },
    { id: 'na', label: TE.to, type: 'select', placeholder: 'np. LTC', options: wybor(naCo(guildId)) },
  ]);
}
// para walut + kwota → liczby gotowe do pokazania i zapisania na tickecie, albo { stop: dlaczego nie }
async function sprawdz(guildId, zId, naId) {
  const [z, na] = [ustawienia.waluta(zId), ustawienia.waluta(naId)];
  const wlaczone = new Set(ustawienia.wlaczone(guildId).map((w) => w.id));
  const wylaczona = [z, na].find((w) => !w || !wlaczone.has(w.id));
  if (!z || !na || wylaczona) return { stop: ui.fill(BLEDY.offCurrency, { name: wylaczona?.name || 'To' }) };
  if (z.id === na.id) return { stop: BLEDY.samePair };
  const p = ustawienia.prowizja(guildId, z.id, na.id);
  if (p === null) return { stop: ui.fill(BLEDY.noPair, { from: z.name, to: na.name }) };
  return { z, na, pct: p, promoPct: (p && (await promocje.dla(guildId, z.id))?.pct) || 0 };
}
const zlaKwota = (gr) => (!gr ? 'Wpisz **kwotę** jako liczbę, np. __50.00__.' : gr < config.wymiana.min * 100 || gr > MAX ? `**Wymieniamy** od ${ui.code(ui.kwota(config.wymiana.min))} do ${ui.code(ui.kwota(config.wymiana.max))}.` : null);
async function wynik(i, tryb) {
  const wpisane = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!wpisane) return ui.notice(zlaKwota(wpisane), 'err');
  const kod = ui.wartosc(i, 'waluta') || config.currency;
  const kurs = await kursy.kurs(kod);
  if (!kurs) return ui.notice(ui.fill(BLEDY.noRate, { code: ui.code(kod) }), 'err');
  const gr = Math.round(wpisane * kurs);
  const p = await sprawdz(i.guildId, ui.wartosc(i, 'z'), ui.wartosc(i, 'na'));
  const kwotaGr = p.stop || tryb === 'get' || gr > MAX ? gr : ustawienia.ileWyslac(i.guildId, { naReke: gr, pct: p.pct, promoPct: p.promoPct });
  const stop = p.stop || zlaKwota(kwotaGr);
  if (stop) return ui.notice(stop, 'err');
  const { feeGr, outGr } = ustawienia.policz(i.guildId, { kwotaGr, pct: p.pct, promoPct: p.promoPct });
  if (outGr <= 0) return ui.notice('**Za mała** kwota - prowizja zjadłaby __całość__.', 'err');
  // przy obcej walucie obok kwoty w PLN stoi też ta przeliczona
  const obie = (g, wzor = ui.code) => (kurs === 1 ? wzor(ui.zl(g)) : `${wzor(ui.zl(g))} ${ui.code(`${(g / kurs / 100).toFixed(2)} ${kod}`)}`);
  return ui.panel({
    title: TC.result,
    blocks: [[
      ui.row('Wymiana', ui.code(`${p.z.name} → ${p.na.name}`), e('wymiana')),
      ui.row('Wysyłasz', obie(kwotaGr), e('wplata')),
      ui.row('Prowizja', `${ui.code(ui.zl(feeGr))}${p.promoPct ? ` (promocja ${ui.code(`-${p.promoPct}%`)})` : ''}`, e('procent')),
      ui.row('Dostajesz', obie(outGr, ui.gruby), e('wyplata')),
      kurs === 1 ? null : ui.row('Kurs', ui.code(`1 ${kod} = ${kurs.toFixed(4)} ${config.currency}`), e('statystyki')),
    ].filter(Boolean).join('\n')],
    rows: [ui.buttons(ui.button(`wy:start:${p.z.id}:${p.na.id}:${kwotaGr}`, TC.make, e('wymiana')))],
    ephemeral: true,
    footer: TC.title,
  });
}

async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (akcja === 'z') {
    await i.reply(await lista(i.guildId, i.values[0]));
    return registry.reset(i, 'fees');
  }
  if (akcja === 'licz') {
    await i.showModal(okienko(i.guildId, i.values[0] === 'give' ? 'give' : 'get'));
    return registry.reset(i, 'calc');
  }
  if (akcja === 'oblicz') return i.showModal(okienko(i.guildId, 'get', arg));
  if (akcja === 'wynik') {
    await i.deferReply({ flags: ui.EPH }); // kurs waluty może chwilę iść
    return i.editReply(ui.forReply(await wynik(i, arg)));
  }
  return null;
}
// zmiana prowizji, waluty albo promocji → oba panele i ich menu są od razu aktualne
const odswiez = (guild) => ['fees', 'calc'].forEach((k) => registry.refreshSoon(guild, k, 1000));

module.exports = { name: 'prowizje', prefix: 'pf', handle, sprawdz, zlaKwota, zCzego, naCo, wybor, odswiez };
