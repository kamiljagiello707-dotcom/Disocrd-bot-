// 💙 StichShop ˈ POWIADOMIENIA „Wybierz Ping” (jak w FoxShop) – każdy sam bierze role Restocki / Promocje / Konkursy / Ogłoszenia.
// Wybór w menu przełącza rolę: nie masz → dostajesz, masz → zdejmujemy. Role tworzy /setup, a /embed może je od razu pingnąć.
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.pings;
const lista = () => (config.pings || []).slice(0, 25);

function buildPings() {
  const role = lista()
    .map((p) => `${ui.quote(ui.e(p.emoji), `**${p.name}**`)}\n> -# ${p.opis}`)
    .join('\n\n');
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('bell'), T().p1)}\n\n${role}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('pg:menu', T().placeholder, lista().map((p) => ({ label: p.name, value: p.key, emoji: ui.e(p.emoji) })), { min: 1, max: lista().length })],
    banner: 'powiadomienia',
    footer: T().footer,
  });
}
registry.register('pings', () => buildPings());

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const member = interaction.member;
  const dodane = [];
  const zdjete = [];
  let brak = false;
  for (const klucz of interaction.values) {
    const p = lista().find((x) => x.key === klucz);
    const rola = p && ids.roleId(klucz);
    if (!rola) {
      brak = true;
      continue;
    }
    if (member.roles.cache.has(rola)) {
      if (await member.roles.remove(rola, 'Wybierz Ping').catch(() => null)) zdjete.push(p.name);
    } else if (await member.roles.add(rola, 'Wybierz Ping').catch(() => null)) dodane.push(p.name);
  }
  await registry.reset(interaction, 'pings'); // menu wraca do placeholdera – można kliknąć to samo jeszcze raz
  if (!dodane.length && !zdjete.length) return interaction.reply(ui.notice(brak ? config.texts.errors.noSetup : config.texts.errors.generic, 'err'));
  const czesci = [];
  if (dodane.length) czesci.push(`${T().added} ${dodane.map(ui.code).join(' . ')}`);
  if (zdjete.length) czesci.push(`${T().removed} ${zdjete.map(ui.code).join(' . ')}`);
  await interaction.reply(ui.notice(czesci.join(' • '), 'ok'));
  return log(interaction.guild, 'Wybierz Ping', [ui.row(ui.e('user'), 'Osoba', `<@${member.id}>`), dodane.length ? ui.row(ui.e('plus'), 'Dodano', dodane.map(ui.code).join(' . ')) : null, zdjete.length ? ui.row(ui.e('minus'), 'Zdjęto', zdjete.map(ui.code).join(' . ')) : null].filter(Boolean));
}

module.exports = { buildPings, handle };
