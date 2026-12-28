// 🦀 CrabCommunity︲REGULAMIN: menu z regulaminami → prywatnie strony z punktami (Poprzednia / Następna).
// Punkty są w config.js (rules), a liczby w nich bot bierze z configu. Tu jest też „Rzuć okiem na nasz regulamin” z #witamy i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.rules;
const WSTAWKI = {
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  warns: ui.odm(config.punish.auto[0]?.warns || 3, 'ostrzeżenia', 'ostrzeżeń', 'ostrzeżeń'),
  warnDays: ui.odm(config.punish.warnDays, 'dzień', 'dni', 'dni'),
};

registry.register('rules', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'regulamin')],
    rows: [ui.select('rg:sel', TX.placeholder, config.rules.map((r) => ({ label: r.title, description: r.text, value: r.id, emoji: e(r.icon) })))],
    banner: 'rules',
  }),
);

// jedna strona: tytuł działu i ponumerowane punkty
function strona(id, nr) {
  const r = config.rules.find((x) => x.id === id);
  if (!r?.pages.length) return null;
  const n = Math.min(Math.max(0, nr || 0), r.pages.length - 1);
  const s = r.pages[n];
  const punkty = s.lines.map((l, k) => `> **§${k + 1}.** ${ui.fill(l, WSTAWKI)}`);
  return ui.panel({
    title: `${r.title} ${n + 1}/${r.pages.length}`,
    blocks: [[ui.linia(e(r.icon), `**${s.title}:**`), ...punkty].join('\n')],
    rows: r.pages.length > 1 ? [ui.buttons(ui.button(`rg:p:${id}:${n - 1}`, TX.prev, e('powrot'), 'gray', !n), ui.button(`rg:p:${id}:${n + 1}`, TX.next, e('dalej'), 'gray', n === r.pages.length - 1))] : [],
    ephemeral: true,
  });
}
async function handle(i) {
  const [, akcja, id, nr] = i.customId.split(':');
  const p = strona(akcja === 'sel' ? i.values[0] : id, Number(nr));
  if (!p) return null;
  if (akcja === 'p') return i.update(ui.forEdit(p));
  await i.reply(p);
  return registry.reset(i, 'rules');
}

// linia + zdanie o regulaminie z przyciskiem po prawej; bez kanału regulaminu sekcji nie ma
function sekcja(guildId) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: ui.quote(TX.check, e('regulamin')), button: ui.linkButton(url, TX.open, e('regulamin')) }] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
