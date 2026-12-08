// Funkcja: Metody płatności – panel informacyjny z prowizjami (bez przycisków).
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');

const TITLE = 'Metody płatności';
const cfg = () => config.payments;

function feeText(m) {
  if (!m.fee) return 'bez prowizji';
  return `prowizja ${m.fee}%${m.min ? `, min. ${f.money(m.min)}` : ''}`;
}

function panel(guild) {
  const lines = [f.title(':portfel:', 'Akceptujemy'), ...config.paymentMethods.map((m) => f.line(`:${m.icon}:`, `**${m.label}** · __${feeText(m)}__`))];
  lines.push(f.hint(':info:', 'Prowizję doliczamy do ceny produktu.'));
  return builder.build({ guild, title: TITLE, blocks: [lines.join('\n')], image: cfg().banner });
}

module.exports = {
  name: 'platnosci',
  title: TITLE,
  views: { panel },
  commands: [],
  interactions: {},
  events: { botReady: (client) => ensurePanel(client, { key: 'platnosci', channelId: cfg().panelChannelId, payload: panel }) },
};
