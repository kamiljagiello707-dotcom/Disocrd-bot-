// 🍬 SweetShop︲REGULAMIN: dwa zdania na panelu i dwa przyciski. „Przeczytaj Regulamin” otwiera prywatnie strony (1. Zasady Ogólne → 1.1, 1.2…),
// a „Zgłoś Problem” – ticket z pomocą. Punkty są w config.js (rules), liczby w nich bot bierze z configu.
// Tu jest też „Zerknij na nasz regulamin” z #powitalnia i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.rules;
const WSTAWKI = {
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  breakDays: ui.odm(config.legit.breakDays, 'dzień', 'dni', 'dni'),
  confirmH: ui.trwanie(config.lc.confirmH * 3600 * 1000),
};

registry.register('rules', async () =>
  ui.panel({
    title: TX.title,
    blocks: [[ui.linia(e('regulamin'), TX.body), ui.linia(e('pytajnik'), TX.help)].join('\n')],
    rows: [ui.buttons(ui.button('rg:p:0', TX.read, e('regulamin')), ui.button('rg:help', TX.report, e('ticket')))],
    banner: 'rules',
    footer: TX.title,
  }),
);

// jedna strona = jeden dział (punkt o karze wyłączonej w configu znika)
function strona(nr) {
  const ile = config.rules.length;
  const n = Math.min(Math.max(0, nr || 0), ile - 1);
  const dzial = config.rules[n];
  if (!dzial) return ui.notice(config.texts.errors.old, 'info');
  const punkty = dzial.lines.filter((l) => config.legit.breakDays || !l.includes('{breakDays}')).map((l, k) => `> **${n + 1}.${k + 1}** ${ui.fill(l, WSTAWKI)}`);
  return ui.panel({
    title: `${TX.title} - ${n + 1}/${ile}`,
    blocks: [[ui.linia(e(dzial.icon), `**${n + 1}. ${dzial.title}**`), '', ...punkty].join('\n')],
    rows: ile > 1 ? [ui.buttons(ui.button(`rg:p:${n - 1}`, TX.prev, e('powrot'), 'gray', !n), ui.button(`rg:p:${n + 1}`, TX.next, e('dalej'), 'gray', n === ile - 1))] : [],
    ephemeral: true,
    footer: TX.title,
  });
}
async function handle(i) {
  const [, akcja, nr] = i.customId.split(':');
  if (akcja === 'help') return require('./tickets.js').pokazFormularz(i, 'pomoc');
  if (akcja !== 'p') return null;
  const p = strona(Number(nr));
  return i.message?.flags?.has?.(64) ? i.update(ui.forEdit(p)) : i.reply(p); // z panelu: nowa prywatna wiadomość, w środku: ta sama się przewraca
}

// linia + „Zerknij na nasz regulamin” z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: ui.sekcja(e('info'), TX.check), button: ui.linkButton(url, TX.open, e('info')) }, `-# ${TX.note}`] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
