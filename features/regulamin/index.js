// Funkcja: Regulamin – panel, czytanie regulaminu po sekcjach, zgłoszenie problemu (ticket).
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');

const TITLE = 'Regulamin';
const cfg = () => config.rules;

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':regulamin:', 'Korzystając z serwera, **akceptujesz** nasz regulamin.'),
      f.line(':strzalka_prawo:', 'Coś jest niejasne? __Zgłoś__ to obsłudze.'),
    ].join('\n')],
    image: cfg().banner,
    rows: ui.buttonRows(
      ui.button({ id: 'regulamin:read:0', text: 'Przeczytaj regulamin', icon: 'zwoj' }),
      ui.button({ id: 'regulamin:report', text: 'Zgłoś problem', icon: 'ticket' }),
    ),
  });
}

function sectionView(guild, index, ephemeral) {
  const sections = cfg().sections;
  const i = Math.min(Math.max(0, index), sections.length - 1);
  const s = sections[i];
  const lines = [f.title(':zwoj:', `§${i + 1} ${s.title}`), ...s.lines.map((l, n) => f.line(':strzalka_prawo:', `**${i + 1}.${n + 1}** ${l}`))];
  lines.push(f.hint(':info:', `Sekcja ${i + 1} z ${sections.length}`));
  const rows = sections.length > 1 ? ui.buttonRows(
    ui.button({ id: `regulamin:page:${i - 1}`, text: 'Poprzednia', icon: 'strzalka_lewo', disabled: i === 0 }),
    ui.button({ id: `regulamin:page:${i + 1}`, text: 'Następna', icon: 'strzalka_prawo', disabled: i >= sections.length - 1 }),
  ) : undefined;
  return builder.build({ guild, title: TITLE, ephemeral, blocks: [lines.join('\n')], rows });
}

module.exports = {
  name: 'regulamin',
  title: TITLE,
  views: { panel, sectionView },
  commands: [],
  interactions: {
    read: (i) => i.reply(sectionView(i.guild, 0, true)),
    page: (i, [p]) => i.update(sectionView(i.guild, Number(p) || 0, false)),
    report: (i) => require('../tickety').startTicket(i, 'pomoc', { temat: 'Pytanie o regulamin' }),
  },
  events: { botReady: (client) => ensurePanel(client, { key: 'regulamin', channelId: cfg().panelChannelId, payload: panel }) },
};
