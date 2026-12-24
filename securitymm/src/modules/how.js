// 🛡️ SecurityMm™︲JAK DZIAŁA MIDDLEMAN (#jak-działa-middleman): pięć kroków transakcji i menu z odpowiedziami na najczęstsze pytania.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.how;
const kanal = (guildId, klucz, zapas) => ids.channelMention(guildId, klucz, zapas);
const wstawki = (guildId) => ({
  fees: kanal(guildId, 'fees', '#prowizje'),
  kadra: kanal(guildId, 'kadra', '#nasi-middlemani'),
  scam: kanal(guildId, 'scam', '#oszuści'),
  ...Object.fromEntries(['payH', 'partnerH', 'confirmH'].map((k) => [k, ui.code(`${config.deals[k]} h`)])),
});
const doTicketa = (guildId) => {
  const url = ids.channelUrl(guildId, 'tickets');
  return url ? ui.buttons(ui.linkButton(url, TX.button, e('ticket'))) : null;
};

registry.register('how', async (guild) =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'middleman', TX.steps.map((s, n) => ui.linia(e(`nr${n + 1}`), s)).join('\n'))],
    rows: [ui.select('hw:faq', TX.placeholder, TX.faq.map((f, n) => ({ label: f.q, value: String(n), emoji: e(f.icon) }))), doTicketa(guild.id)],
    banner: 'how',
  }),
);

async function handle(i) {
  const f = i.customId === 'hw:faq' && TX.faq[Number(i.values[0])];
  if (!f) return null;
  await i.reply(ui.panel({ title: TX.title, blocks: [`${ui.sekcja(e(f.icon), f.q)}\n${ui.quote(ui.fill(f.a, wstawki(i.guildId)))}`], rows: [doTicketa(i.guildId)], ephemeral: true }));
  return registry.reset(i, 'how');
}

module.exports = { name: 'jak działa middleman', prefix: 'hw', handle };
