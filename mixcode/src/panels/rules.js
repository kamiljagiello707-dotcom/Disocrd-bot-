// 💠 MixCode︲REGULAMIN – panel z menu działów; wybrany dział (albo cały regulamin) pokazuje się tylko klientowi, który kliknął
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.rules;
const dzial = (id) => config.rules.sections.find((s) => s.id === id);
// data zmiany „2026-12-05” → znacznik Discorda (pokazuje się w strefie czasowej klienta)
const dataZmiany = () => {
  const d = config.rules.updated && new Date(`${config.rules.updated}T12:00:00`);
  return d && !Number.isNaN(d.getTime()) ? ui.ts(d.getTime() / 1000, 'D') : null;
};

function buildRulesPanel() {
  const zmiana = dataZmiany();
  const opcje = config.rules.sections.map((s) => ({ label: s.label, value: s.id, emoji: ui.e(s.emoji) }));
  opcje.push({ label: T().allLabel, value: '_all', emoji: ui.e('list') });
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.e('rules'), T().p1), zmiana ? `\n${ui.dane('Ostatnia Zmiana', zmiana)}` : null, '', ui.cta(T().cta)].filter((x) => x !== null).join('\n')],
    rows: [ui.select('rl:show', null, opcje)],
    banner: 'regulamin',
    footer: T().footer,
  });
}
registry.register('rules', () => buildRulesPanel());

// jeden dział: > emotka︲**Nazwa Działu** + punkty „**§1**︲treść”
const blokDzialu = (s, start = 1) => [ui.quote(ui.e(s.emoji), `**${s.label}**`), ...s.rules.map((r, i) => ui.dane(`§${start + i}`, r))].join('\n');

function buildDzial(id) {
  if (id === '_all') {
    let n = 1;
    const bloki = config.rules.sections.map((s) => {
      const b = blokDzialu(s, n);
      n += s.rules.length;
      return b;
    });
    return ui.panel({ title: T().title, blocks: [bloki.join('\n\n')], footer: T().footer, ephemeral: true });
  }
  const s = dzial(id);
  if (!s) return ui.notice(config.texts.errors.generic, 'err');
  return ui.panel({ title: T().title, blocks: [blokDzialu(s)], footer: s.label, ephemeral: true });
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'show') {
    await interaction.reply(buildDzial(interaction.values[0]));
    return registry.reset(interaction, 'rules'); // menu wraca do „Nie wybrano żadnej opcji”
  }
  return null;
}

module.exports = { buildRulesPanel, buildDzial, handle };
