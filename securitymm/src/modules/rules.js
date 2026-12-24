// 🛡️ SecurityMm™︲REGULAMIN: panel z menu działów → wybrany dział (albo cały regulamin) prywatnie.
// Punkty są w config.js (rules), a liczby (kwoty, terminy, liczba ticketów) bot bierze z ustawień, więc zawsze się zgadzają.
// Dział „Kary” składa się sam z progów ostrzeżeń (config.warns). Tu jest też sekcja „Sprawdź nasz regulamin” z powitalni i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { KARY } = require('../services/moderacja.js');

const { e } = ui;
const TX = config.texts.rules;
const D = config.deals;
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');

const wstawki = () => ({
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  minAmount: ui.kwota(D.minAmount),
  maxAmount: ui.kwota(D.maxAmount),
  ...Object.fromEntries(['partnerH', 'termsH', 'payH', 'confirmH'].map((k) => [k, `${D[k]} h`])),
});
const kary = () => ({
  title: 'Kary',
  icon: 'mlotek',
  lines: [
    `Ostrzeżenie znika po \`${dni(config.warns.expireDays)}\`.`,
    ...config.warns.punish.map((k) => `\`${ui.odm(k.at, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń')}\` = __${KARY[k.action].opis((k.minutes || 0) * 60 * 1000).toLowerCase()}__.`),
    ...config.rulesPunish,
  ],
});
const dzialy = () => [...config.rules, kary()];

registry.register('rules', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'regulamin')],
    rows: [ui.select('rg:dzial', TX.placeholder, [...dzialy().map((d, n) => ({ label: d.title, value: String(n), emoji: e(d.icon) })), { label: TX.all, value: 'all', emoji: e('regulamin') }])],
    banner: 'rules',
  }),
);

async function handle(i) {
  if (i.customId !== 'rg:dzial') return null;
  const dane = wstawki();
  const lista = dzialy();
  const wybrane = i.values[0] === 'all' ? lista : [lista[Number(i.values[0])]].filter(Boolean);
  if (!wybrane.length) return null;
  const dzial = (d) => [ui.sekcja(e(d.icon), `${d.title}:`), ...d.lines.map((l) => ui.li(ui.fill(l, dane)))].join('\n');
  await i.reply(ui.panel({ title: TX.title, blocks: wybrane.flatMap((d, n) => [...(n ? ['sep'] : []), dzial(d)]), ephemeral: true }));
  return registry.reset(i, 'rules');
}

// układ 1:1 jak na zdjęciu wzoru: linia, nagłówek z przyciskiem po prawej i szare zdanie pod nim (bez kanału regulaminu sekcji nie ma)
function sekcja(guildId) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: ui.sekcja(e('regulamin'), TX.check), button: ui.linkButton(url, TX.open, e('lupa')) }, `-# ${TX.text}`] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
