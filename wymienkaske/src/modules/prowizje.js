// 🌊 Wymień Kaskę︲PROWIZJE (#prowizje): menu z walutami → prywatna lista „BLIK → LTC - Prowizja wynosi: 6%” i KALKULATOR (#oblicz-prowizję):
// „Ile Dostanę?” (wpisujesz, ile wysyłasz) albo „Ile Muszę Wysłać?” (wpisujesz, ile chcesz dostać) → wynik z przyciskiem, który od razu otwiera ticket.
// Prowizje i waluty zmienia Panel Ownera – panel, kalkulator i nowe tickety biorą je zawsze z services/ustawienia.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const promocje = require('./promos.js');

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
    rows: [ui.select('pf:z', TF.placeholder, zCzego(guild.id).map((w) => ({ label: w.name, description: `Prowizje dla ${w.name}`, value: w.id, emoji: e(w.emoji) })))],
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
      ].filter(Boolean).join('\n') || ui.cta('**Bez** żadnych __ukrytych opłat__!', e('info')),
    ],
    rows: [ui.buttons(ui.button(`pf:oblicz:${z.id}`, TF.calc, e('kalkulator')), ui.button(`wy:start:${z.id}`, TC.make, e('wymiana')))],
    ephemeral: true,
    footer: TF.title,
  });
}

// ───────────── KALKULATOR ─────────────
// tryb: get = wpisujesz, ile wysyłasz • give = wpisujesz, ile chcesz dostać
function okienko(guildId, tryb, zId) {
  const on = ustawienia.wlaczone(guildId);
  return ui.modal(`pf:wynik:${tryb}`, tryb === 'get' ? TC.get : TC.give, [
    { id: 'kwota', label: `${tryb === 'get' ? 'Ile Wysyłasz?' : 'Ile Chcesz Dostać?'} (${config.currency})`, placeholder: 'np. 100', max: 12 },
    { id: 'z', label: TE.from, type: 'select', placeholder: 'np. BLIK', options: wybor(zCzego(guildId), zId) },
    { id: 'na', label: TE.to, type: 'select', placeholder: 'np. LTC', options: wybor(on) },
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
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!gr) return ui.notice(zlaKwota(gr), 'err');
  const p = await sprawdz(i.guildId, ui.wartosc(i, 'z'), ui.wartosc(i, 'na'));
  const kwotaGr = p.stop || tryb === 'get' || gr > MAX ? gr : ustawienia.ileWyslac(i.guildId, { naReke: gr, pct: p.pct, promoPct: p.promoPct });
  const stop = p.stop || zlaKwota(kwotaGr);
  if (stop) return ui.notice(stop, 'err');
  const { feeGr, outGr } = ustawienia.policz(i.guildId, { kwotaGr, pct: p.pct, promoPct: p.promoPct });
  if (outGr <= 0) return ui.notice('**Za mała** kwota - prowizja zjadłaby __całość__.', 'err');
  return ui.panel({
    title: TC.result,
    blocks: [[
      ui.row('Wymiana', ui.code(`${p.z.name} → ${p.na.name}`), e('wymiana')),
      ui.row('Wysyłasz', ui.code(ui.zl(kwotaGr)), e('wplata')),
      ui.row('Prowizja', `${ui.code(ui.zl(feeGr))}${p.promoPct ? ` (promocja ${ui.code(`-${p.promoPct}%`)})` : ''}`, e('procent')),
      ui.row('Dostajesz', ui.gruby(ui.zl(outGr)), e('wyplata')),
    ].join('\n')],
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
  if (akcja === 'wynik') return i.reply(await wynik(i, arg));
  return null;
}
// zmiana prowizji, waluty albo promocji → oba panele i ich menu są od razu aktualne
const odswiez = (guild) => ['fees', 'calc'].forEach((k) => registry.refreshSoon(guild, k, 1000));

module.exports = { name: 'prowizje', prefix: 'pf', handle, sprawdz, zlaKwota, zCzego, wybor, odswiez };
