// 🌊 Wymień Kaskę︲REGULAMIN: menu z regulaminami → prywatnie strony z punktami (Poprzednia / Następna).
// Punkty są w config.js (rules), a liczby w nich bot bierze z ustawień. Tu jest też „Sprawdź nasz regulamin” z #nowe-osoby i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.rules;
const wstawki = (guildId) => ({
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  breakDays: ui.odm(config.legit.breakDays, 'dzień', 'dni', 'dni'),
  min: ui.zl(ustawienia.wez(guildId, 'minFeeGr')),
});

registry.register('rules', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'regulamin')],
    rows: [ui.select('rg:sel', TX.placeholder, config.rules.map((r) => ({ label: r.title, description: r.text, value: r.id, emoji: e(r.icon) })))],
    banner: 'rules',
    footer: TX.title,
  }),
);

// jedna strona: tytuł działu i ponumerowane punkty (punkt o karze wyłączonej w configu znika)
function strona(guildId, id, nr) {
  const r = config.rules.find((x) => x.id === id);
  if (!r?.pages.length) return null;
  const n = Math.min(Math.max(0, nr || 0), r.pages.length - 1);
  const s = r.pages[n];
  const dane = wstawki(guildId);
  const punkty = s.lines.filter((l) => config.legit.breakDays || !l.includes('{breakDays}')).map((l, k) => `> **§${k + 1}.** ${ui.fill(l, dane)}`);
  return ui.panel({
    title: `${r.title} ${n + 1}/${r.pages.length}`,
    blocks: [[ui.linia(e(r.icon), `**${s.title}:**`), ...punkty].join('\n')],
    rows: r.pages.length > 1 ? [ui.buttons(ui.button(`rg:p:${id}:${n - 1}`, TX.prev, e('powrot'), 'gray', !n), ui.button(`rg:p:${id}:${n + 1}`, TX.next, e('dalej'), 'gray', n === r.pages.length - 1))] : [],
    ephemeral: true,
    footer: TX.title,
  });
}
async function handle(i) {
  const [, akcja, id, nr] = i.customId.split(':');
  const p = strona(i.guildId, akcja === 'sel' ? i.values[0] : id, Number(nr));
  if (!p) return null;
  if (akcja === 'p') return i.update(ui.forEdit(p));
  await i.reply(p);
  return registry.reset(i, 'rules');
}

// linia + „Sprawdź nasz regulamin” z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: ui.sekcja(e('info'), TX.check), button: ui.linkButton(url, TX.open, e('info')) }, `-# ${TX.note}`] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
