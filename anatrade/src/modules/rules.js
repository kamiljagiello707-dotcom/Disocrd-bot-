// 💧 Anatrade™︲REGULAMIN: panel z menu działów → wybrany dział (albo cały regulamin) prywatnie. Tak samo #regulamin-sprzedawcy.
// Punkty są w config.js (rules, sellerRules), a liczby (czas na legit checka, przerwy, limity) bot bierze z ustawień, więc zawsze się zgadzają.
// Dział „Kary” składa się sam z progów ostrzeżeń (config.warns). Tu jest też „Sprawdź nasz regulamin” z powitalni i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const { KARY } = require('../services/moderacja.js');

const { e } = ui;
const TX = config.texts.rules;
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');
const ostrzezenia = (n) => ui.odm(n, 'ostrzeżenie', 'ostrzeżenia', 'ostrzeżeń');

const wstawki = async (guildId) => ({
  lcH: `${ustawienia.wez(guildId, 'lcHours')} h`,
  proofMin: `${config.legit.proofMin} min`,
  breakDays: dni(config.legit.breakDays),
  rewardDays: dni(config.rewards.validDays),
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  share: `${await sellers.udzial(guildId)}%`,
  maxWarns: ostrzezenia(config.sellers.maxWarns),
});
// punkt o czymś wyłączonym w configu (0) znika z regulaminu
const wylaczone = () => [config.legit.breakDays ? null : '{breakDays}', config.sellers.maxWarns ? null : '{maxWarns}'].filter(Boolean);
const kary = () => ({
  title: 'Kary',
  icon: 'mlotek',
  lines: [
    `Ostrzeżenie znika po \`${dni(config.warns.expireDays)}\`.`,
    ...config.warns.punish.map((k) => `\`${ostrzezenia(k.at)}\` = __${KARY[k.action].opis((k.minutes || 0) * 60 * 1000).toLowerCase()}__.`),
    ...config.rulesPunish,
  ],
});

const PANELE = {
  rules: { tx: TX, dzialy: () => [...config.rules, kary()] },
  sellerRules: { tx: config.texts.sellerRules, dzialy: () => config.sellerRules },
};
for (const [klucz, { tx, dzialy }] of Object.entries(PANELE))
  registry.register(klucz, async () =>
    ui.staly({
      title: tx.title,
      blocks: [ui.zaczepka(tx, 'regulamin')],
      rows: [ui.select(`rg:${klucz}`, tx.placeholder, [...dzialy().map((d, n) => ({ label: d.title, value: String(n), emoji: e(d.icon) })), { label: tx.all, value: 'all', emoji: e('regulamin') }])],
      banner: klucz,
      footer: tx.title,
    }),
  );

async function handle(i) {
  const klucz = i.customId.split(':')[1];
  const p = PANELE[klucz];
  if (!p) return null;
  const dane = await wstawki(i.guildId);
  const bez = wylaczone();
  const wybrane = i.values[0] === 'all' ? p.dzialy() : [p.dzialy()[Number(i.values[0])]].filter(Boolean);
  const dzial = (d) => [ui.sekcja(e(d.icon), `${d.title}:`), ...d.lines.filter((l) => !bez.some((w) => l.includes(w))).map((l) => ui.li(ui.fill(l, dane)))].join('\n');
  await i.reply(ui.panel({ title: p.tx.title, blocks: wybrane.flatMap((d, n) => [...(n ? ['sep'] : []), dzial(d)]), ephemeral: true }));
  return registry.reset(i, klucz);
}

// linia + nagłówek z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId, naglowek, dopisek) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: naglowek, button: ui.linkButton(url, TX.open, e('info')) }, `-# ${dopisek}`] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
