// 💙 kxnto™︲WYBIERZ PINGA: menu z powiadomieniami (Ogłoszenia, Nowe Projekty, Promocje, Wolne Terminy, Konkursy, Partnerstwa) –
// wybrane pingi przełączają się (masz → zdejmuje, nie masz → daje). Bot używa ich sam: nowy projekt w portfolio, konkurs, ogłoszenie…
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const { e } = ui;
const pigulki = (lista) => (lista.length ? lista.map((x) => ui.code(x)).join(' . ') : ui.code('Brak'));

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

// ping roli na kanale – osobna wiadomość, która zaraz znika (powiadomienie zostaje, a kanał jest czysty)
async function ping(ch, klucz) {
  const rola = klucz && ids.roleId(ch.guild.id, klucz);
  if (!rola) return null;
  const msg = await ch.send({ content: `<@&${rola}>`, allowedMentions: { roles: [rola] } }).catch(() => null);
  if (msg) setTimeout(() => msg.delete().catch(() => {}), 4000).unref?.();
  return msg;
}

async function handle(i) {
  if (i.customId !== 'pg:sel') return null;
  await i.deferReply({ flags: ui.EPH });
  const member = await i.guild.members.fetch(i.user.id);
  const dodane = [];
  const zdjete = [];
  for (const klucz of i.values) {
    const p = config.pings.find((x) => x.role === klucz);
    const rola = p && ids.roleId(i.guildId, klucz);
    if (!rola) continue;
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
  await log(i.guild, 'serwer', 'Zmiana Pingów', [ui.row('Osoba', `<@${i.user.id}>`), dodane.length ? ui.row('Włączył', pigulki(dodane)) : null, zdjete.length ? ui.row('Wyłączył', pigulki(zdjete)) : null], { user: i.user });
  return i.editReply(
    ui.forEdit(
      ui.panel({
        title: 'Twoje Pingi',
        blocks: [
          [
            ui.quote(dodane.length ? '**Zapisane!** Damy Ci znać, jak coś __wpadnie__.' : '**Zapisane!** Mniej pingów, mniej __spamu__.', e('ok')),
            '',
            dodane.length ? ui.row('Włączone', pigulki(dodane)) : null,
            zdjete.length ? ui.row('Wyłączone', pigulki(zdjete)) : null,
            ui.row('Masz Teraz', pigulki(masz)),
          ]
            .filter((x) => x !== null)
            .join('\n'),
        ],
        ephemeral: true,
        footer: 'Wybierz Pinga',
      }),
    ),
  );
}

module.exports = { name: 'pingi', prefix: 'pg', handle, ping };
