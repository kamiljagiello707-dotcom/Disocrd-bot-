// 🧨 Anatrade™︲REGULAMIN: panel z jednym przyciskiem → krótkie zasady prywatnie (sekcje z config.rules)
// + sekcja „Sprawdź nasz regulamin” z przyciskiem obok (powitalnia i #zaproszenia).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.rules;

registry.register('rules', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'regulamin')], rows: [ui.buttons(ui.button('rg:read', TX.button, e('regulamin')))], banner: 'rules', footer: TX.title }));

// linia + nagłówek z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId, naglowek, dopisek) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: naglowek, button: ui.linkButton(url, TX.open, e('info')) }, `-# ${dopisek}`] : [];
}

const zasady = () =>
  ui.panel({
    title: TX.title,
    blocks: config.rules.flatMap((r, n) => [...(n ? ['sep'] : []), [ui.sekcja(e(r.icon), `${r.title}:`), ...r.lines.map((l) => ui.li(l))].join('\n')]),
    ephemeral: true,
  });

const handle = (i) => (i.customId === 'rg:read' ? i.reply(zasady()) : null);

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
