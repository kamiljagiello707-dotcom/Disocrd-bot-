// 🎮 TanieGierki︲WYBIERZ PINGA: menu z pingami (Promocje, Restock, Nowe Gierki, Konkursy, Ogłoszenia, Partnerstwa) –
// zaznaczone pingi przełączają się (masz → zdejmuje, nie masz → daje). Odpowiedź prywatna z listą Twoich pingów.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const { e } = ui;

async function panelPingow() {
  const tx = config.texts.pings;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('bell')), '', ui.cta(tx.cta)].join('\n')],
    rows: [ui.select('pg:sel', tx.placeholder, config.pings.map((p) => ({ label: p.label, value: p.role, emoji: e(p.emoji) })), { min: 1, max: config.pings.length })],
    banner: 'pingi',
    footer: 'Wybierz Pinga',
  });
}
registry.register('pings', panelPingow);

async function handle(i) {
  if (i.customId !== 'pg:sel') return null;
  await i.deferReply({ flags: ui.EPH });
  const member = await i.guild.members.fetch(i.user.id);
  const dodane = [];
  const zdjete = [];
  for (const klucz of i.values) {
    const p = config.pings.find((x) => x.role === klucz);
    const rola = ids.roleId(i.guildId, klucz);
    if (!p || !rola) continue;
    if (member.roles.cache.has(rola)) {
      await member.roles.remove(rola, 'Wybierz pinga');
      zdjete.push(p.label);
    } else {
      await member.roles.add(rola, 'Wybierz pinga');
      dodane.push(p.label);
    }
  }
  await registry.reset(i, 'pings');
  if (!dodane.length && !zdjete.length) return i.editReply(ui.forEdit(ui.notice(config.texts.errors.notSetup, 'err')));
  const masz = config.pings.filter((p) => member.roles.cache.has(ids.roleId(i.guildId, p.role))).map((p) => p.label);
  await log(i.guild, 'serwer', 'Zmiana Pingów', [ui.row('Osoba', `<@${i.user.id}>`), dodane.length ? ui.row('Włączył', dodane.map((x) => ui.code(x)).join(' . ')) : null, zdjete.length ? ui.row('Wyłączył', zdjete.map((x) => ui.code(x)).join(' . ')) : null], { user: i.user });
  return i.editReply(
    ui.forEdit(
      ui.panel({
        title: 'Twoje Pingi',
        blocks: [
          [
            dodane.length ? ui.row('Włączone', dodane.map((x) => ui.code(x)).join(' . ')) : null,
            zdjete.length ? ui.row('Wyłączone', zdjete.map((x) => ui.code(x)).join(' . ')) : null,
            ui.row('Masz Teraz', masz.length ? masz.map((x) => ui.code(x)).join(' . ') : ui.code('Brak')),
          ]
            .filter(Boolean)
            .join('\n'),
        ],
        ephemeral: true,
        footer: 'Wybierz Pinga',
      }),
    ),
  );
}

module.exports = { name: 'pingi', prefix: 'pg', handle };
