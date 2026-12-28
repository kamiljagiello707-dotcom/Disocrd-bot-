// 🦀 CrabCommunity︲PANEL OWNERA (właściciel i współwłaściciel): ochrona, rekrutacja, Media, FAQ, wpłaty, linki do profili i „Więcej XP” na wybrany czas.
// Każde ustawienie zapisuje się w MongoDB i od razu zmienia panele na serwerze.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const xp = require('../services/xp.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.owner;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const DZIEN = 24 * 60 * 60 * 1000;
const X = (n) => `x${String(n).replace('.', ',')}`;
const okienkoXp = (guildId) =>
  ui.modal('ow:xpM', 'Więcej XP', [
    { id: 'x', label: 'Ile Razy Więcej?', type: 'select', options: [1.5, 2, 3].map((n) => ({ label: X(n), value: String(n), default: n === (xp.akcja(guildId)?.x || 2) })) },
    { id: 'czas', label: 'Na Jak Długo?', description: 'Puste = koniec akcji', placeholder: 'np. 24h albo 3d', required: false, max: 12 },
  ]);
const OPCJE = [
  { id: 'ochrona', label: 'Ochrona Serwera', text: 'Linki, reklamy, słowa i RAID', icon: 'tarcza', widok: (g) => require('./ochrona.js').widok(g.id) },
  { id: 'xp', label: 'Więcej XP', text: 'Np. x2 na cały weekend', icon: 'rakieta', modal: (g) => okienkoXp(g.id) },
  { id: 'rekrutacja', label: 'Rekrutacja', text: 'Kogo szukamy i jakie są wymagania', icon: 'kadra', widok: (g) => require('./recruit.js').widokOwnera(g.id) },
  { id: 'media', label: 'Media I Partnerstwa', text: 'Kto nagrywa i kto robi reklamy', icon: 'film', widok: (g) => require('./media.js').widokOwnera(g) },
  { id: 'wplaty', label: 'Wpłaty Na Projekt', text: 'Cel zbiórki i dane do wpłat', icon: 'serce', widok: (g) => require('./wplaty.js').widokOwnera(g.id) },
  { id: 'faq', label: 'FAQ', text: 'Pytania i odpowiedzi', icon: 'pytajnik', widok: (g) => require('./faq.js').widokOwnera(g.id) },
  { id: 'social', label: 'Social Media', text: 'Linki do naszych profili', icon: 'social', modal: (g) => require('./panele.js').okienkoLinkow(g.id) },
];

registry.register('owner', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'korona')],
    rows: [ui.select('ow:opt', TX.placeholder, OPCJE.map((o) => ({ label: o.label, description: o.text, value: o.id, emoji: e(o.icon) })))],
    banner: 'owner',
  }),
);

async function zapiszXp(i) {
  const x = Number(ui.wartosc(i, 'x')) || 2;
  const wpis = ui.wartosc(i, 'czas');
  const ms = wpis ? ui.czas(wpis) : 0;
  if (ms === null || ms > 30 * DZIEN) return ODP('**Czas** wpisz tak: `24h` albo `3d` (najwyżej `30 dni`).', 'err');
  const until = Date.now() + ms;
  await ustawienia.ustaw(i.guildId, 'xp', ms ? { x, until } : { x: 1, until: 0 });
  await registry.refresh(i.guild, 'levels');
  await log(i.guild, 'serwer', 'Więcej XP', [ui.row('XP', ui.code(ms ? X(x) : 'Zwykłe'), e('rakieta')), ms ? ui.row('Do Kiedy', ui.ts(until / 1000, 'f'), e('zegar')) : null, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))]);
  return ODP(ms ? `**XP** leci teraz ${ui.code(X(x))} do ${ui.ts(until / 1000, 'f')}.` : '**Koniec** akcji - XP leci __normalnie__.');
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'xpM') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await zapiszXp(i)));
  }
  const o = akcja === 'opt' && OPCJE.find((x) => x.id === i.values[0]);
  if (!o) return null;
  if (o.modal) await i.showModal(o.modal(i.guild));
  else await i.reply(await o.widok(i.guild));
  return registry.reset(i, 'owner');
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
