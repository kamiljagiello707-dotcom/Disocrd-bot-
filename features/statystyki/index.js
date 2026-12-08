// Funkcja: Nasze statystyki – panel odświeżany automatycznie co kilka minut.
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const f = require('../../utils/format');
const shop = require('../../database/shop');
const { ensurePanel } = require('../../utils/panels');

const TITLE = 'Nasze statystyki';
const cfg = () => config.stats;

function panel(guild, now = Date.now()) {
  const s = shop.shopStats();
  const main = [
    f.field(':legit_check:', 'Legit checki', f.number(s.legitChecks)),
    f.field(':pieniadze:', 'Wartość zamówień', f.money(s.ordersValue + s.lcValue)),
    f.field(':serce:', 'Zaufało nam', `${f.number(s.clients)} osób`),
    f.field(':members:', 'Osoby na serwerze', f.number(guild?.memberCount ?? 0)),
    f.field(':hot:', 'Największa transakcja', f.money(s.biggest)),
  ].join('\n');
  const icon = guild?.iconURL?.({ size: 128, extension: 'png' });
  return builder.build({
    guild, title: TITLE,
    blocks: [
      icon ? { text: main, thumbnail: icon } : main,
      [
        f.line(':odswiez:', `Statystyki odświeżają się co **${cfg().refreshMinutes} min**.`),
        f.fieldRaw(':zegar:', 'Ostatnia aktualizacja', f.ts(now, 'R')),
      ].join('\n'),
    ],
  });
}

module.exports = {
  name: 'statystyki',
  title: TITLE,
  views: { panel },
  commands: [],
  interactions: {},
  events: {
    botReady: async (client) => {
      const refresh = () => ensurePanel(client, { key: 'statystyki', channelId: cfg().panelChannelId, payload: (g) => panel(g) }).catch((e) => console.warn('[statystyki]', e.message));
      await refresh();
      if (cfg().panelChannelId) setInterval(refresh, cfg().refreshMinutes * 60 * 1000).unref?.();
    },
  },
};
