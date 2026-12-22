// 💙 kxnto™︲NASZA STRONA: panel z przyciskiem-linkiem. Adres z .env (SITE_URL) albo ustawiony z Discorda: Panel Ownera → Nasza Strona.
// Brak adresu = przycisk „Strona już niedługo!” (nic się nie wywala), a po ustawieniu panel odświeża się sam.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { Guild } = require('../db/models');

const { e } = ui;

// poprawny adres https://… albo null
function adres(txt) {
  const t = String(txt || '').trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.toString() : null;
  } catch {
    return null;
  }
}
const url = async (guildId) => adres((await Guild.findOne({ guildId }, { siteUrl: 1 }).lean())?.siteUrl || config.siteUrl);

async function panelStrony(guild) {
  const tx = config.texts.site;
  const link = await url(guild.id);
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('site')), '', ui.cta(link ? tx.cta : '**Strona** jest jeszcze w __budowie__ - **zaglądaj** tu niedługo!')].join('\n')],
    rows: [ui.buttons(link ? ui.linkButton(link, tx.button, e('site')) : ui.button('st:brak', tx.soon, e('time'), 'gray', true))],
    banner: 'strona',
    footer: 'Nasza Strona',
  });
}
registry.register('site', panelStrony);

module.exports = { name: 'strona', url, adres };
