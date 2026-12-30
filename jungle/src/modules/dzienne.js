// 🐒 JungleExchange︲DZIENNE LC (#dzienne·lc): ile legit checków i na jaką kwotę wpadło dzisiaj, rekord dnia i ile do niego brakuje.
// Karta i liczniki w nazwach kanałów odświeżają się same co config.stats.everyMin min, a po każdej legitce od razu.
// O północy wpada nowa karta, a wczorajsza dostaje ostateczne liczby i zostaje na kanale jako historia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const { rekord, statyDnia, lcTxt } = require('./lc.js');

const { e } = ui;
const TX = config.texts.dailyLc;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;

// koniec = dzień już minął: zostają same wyniki, bez „ile brakuje”
async function karta(guild, dzien, koniec = false) {
  const [s, naj] = await Promise.all([statyDnia(guild.id, dzien), rekord(guild.id, dzien)]); // naj = najlepszy z wcześniejszych dni
  const pobity = s.n > (naj?.n || 0);
  const bloki = [
    [
      ui.row('Data', ui.code(ui.dataTxt(ui.naDate(dzien))), e('kalendarz')),
      ui.row('Łącznie Wystawiono', ui.code(lcTxt(s.n)), e('legit')),
      ui.row('Łączna Wartość', ui.code(ui.zl(s.gr)), e('pieniadze')),
    ].join('\n'),
  ];
  if (naj || s.n) {
    const wiersze = [ui.row('Rekord Dzienny', ui.code(lcTxt(pobity ? s.n : naj.n)), e('medal'))];
    if (!koniec) wiersze.push(pobity ? ui.linia(e('ogien'), TX.record) : ui.row('Do Rekordu Brakuje', ui.code(lcTxt(naj.n + 1 - s.n)), e('topka')));
    bloki.push('sep', wiersze.join('\n'));
  }
  return ui.panel({ title: TX.title, blocks: [...bloki, 'sep', ui.cta(TX.thanks, e('serce'))], banner: 'dailyLc', footer: TX.title });
}
const dzienKarty = (guildId) => state.get(guildId).settings.lcDay || ui.dzien();
registry.register('dailyLc', async (guild) => karta(guild, dzienKarty(guild.id)));

// zaczął się nowy dzień (także wtedy, gdy bot był o północy wyłączony)
async function nowyDzien(guild) {
  const dzis = ui.dzien();
  const { settings, panels } = state.get(guild.id);
  if (settings.lcDay === dzis) return;
  if (!settings.lcDay) return void (panels.dailyLc && (await state.ustaw(guild.id, 'settings', 'lcDay', dzis))); // karta z /setup jest już z dzisiaj
  const id = ids.channelId(guild.id, 'dailyLc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const stara = panels.dailyLc?.channelId === id && (await ch.messages.fetch(panels.dailyLc.messageId).catch(() => null));
  if (stara) await ui.edytuj(stara, await karta(guild, settings.lcDay, true)).catch((err) => console.error('⚠️ Dzienne LC:', err.message));
  const nowa = await ch.send(await karta(guild, dzis));
  await state.zapiszMapy(guild.id, { panels: { dailyLc: { channelId: id, messageId: nowa.id } }, settings: { lcDay: dzis } }); // jeden zapis – restart w połowie nie zrobi dwóch kart
}

// o „okrągłych” godzinach (12:05, 12:10…), a po restarcie od razu
const ostatnio = new Map(); // guildId → numer ostatniego odświeżenia
async function tick(guild) {
  await nowyDzien(guild);
  const teraz = Math.floor(Date.now() / CO_MS);
  if (ostatnio.get(guild.id) === teraz) return;
  ostatnio.set(guild.id, teraz);
  await registry.refresh(guild, 'dailyLc');
  await liczniki.odswiez(guild);
}

module.exports = { name: 'dzienne lc', tick };
