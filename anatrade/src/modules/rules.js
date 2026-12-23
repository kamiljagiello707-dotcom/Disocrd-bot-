// 🧨 Anatrade™︲REGULAMIN: panel z jednym przyciskiem → krótkie zasady prywatnie (sekcje z config.rules)
// + sekcja „Sprawdź nasz regulamin” z przyciskiem obok (powitalnia i #zaproszenia) i #regulamin-sprzedawcy (config.sellerRules).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.rules;

const SP = config.texts.sellerRules;

const panel = (tx, id, banner) => async () => ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'regulamin')], rows: [ui.buttons(ui.button(id, tx.button, e('regulamin')))], banner, footer: tx.title });
registry.register('rules', panel(TX, 'rg:read', 'rules'));
registry.register('sellerRules', panel(SP, 'rg:seller', 'sellerRules'));

// linia + nagłówek z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId, naglowek, dopisek) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: naglowek, button: ui.linkButton(url, TX.open, e('info')) }, `-# ${dopisek}`] : [];
}

const zasady = (title, punkty) =>
  ui.panel({
    title,
    blocks: punkty.flatMap((r, n) => [...(n ? ['sep'] : []), [ui.sekcja(e(r.icon), `${r.title}:`), ...r.lines.map((l) => ui.li(l))].join('\n')]),
    ephemeral: true,
  });

const handle = (i) => (i.customId === 'rg:seller' ? i.reply(zasady(SP.title, config.sellerRules)) : i.customId === 'rg:read' ? i.reply(zasady(TX.title, config.rules)) : null);

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
