// 🌴 BeachShop︲PARTNERSTWA (#partnerstwa): administracja wkleja tu reklamy partnerów, a panel zawsze wraca na dół.
// Przycisk otwiera ticket „Współpraca” (config.tickets.types).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');

const TX = config.texts.partners;

registry.register('partners', async () => ui.panel({ title: TX.title, blocks: ui.uklad(TX, 'wspolpraca', { tytul: TX.info, wiersze: TX.points.map((x) => ui.linia(ui.e(x.icon), x.text)) }), rows: [ui.buttons(ui.button('pa:new', TX.button, ui.e('wspolpraca')))], banner: 'partners', footer: TX.title }));

const handle = (i) => (i.customId === 'pa:new' ? require('./tickets.js').pokazFormularz(i, 'wspolpraca') : null);
async function messageCreate(msg) {
  if (msg.guild && msg.author?.id !== msg.client.user.id && msg.channelId === ids.channelId(msg.guild.id, 'partners')) sticky.poWiadomosci(msg.channel, 'partners');
}

module.exports = { name: 'partnerstwa', prefix: 'pa', handle, events: { messageCreate } };
