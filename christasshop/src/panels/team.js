// 🎄 ChristasShop ˈ NASZA KADRA – panel z przyciskiem → lista sprzedawców (rola Sprzedawca) → karta sprzedawcy:
// awatar, ilość legitek, kasa przyjęta i 5 ostatnich legit checków (wszystko liczy się samo z LC i zamówień)
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const registry = require('./registry.js');

const T = () => config.texts.team;
const data = (unix) => new Date(unix * 1000).toLocaleDateString('pl-PL', { timeZone: config.timezone });

function buildTeamPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('user'), T().p1)}\n${ui.quote(ui.e('arrow'), T().cta)}`],
    rows: [ui.buttons(ui.button('tm:all', T().button, ui.e('user')))],
    banner: 'kadra',
  });
}
registry.register('team', () => buildTeamPanel());

// sprzedawcy = osoby z rolą Sprzedawca (lista z serwera, odświeżana co minutę)
let cache = { at: 0, list: [] };
async function sprzedawcy(guild) {
  const rola = ids.roleId('seller');
  if (!rola) return [];
  if (Date.now() - cache.at < 60000 && cache.guild === guild.id) return cache.list;
  await guild.members.fetch().catch(() => null);
  const list = [...(guild.roles.cache.get(rola)?.members?.values() || [])].filter((m) => !m.user.bot);
  list.sort((a, b) => sales.sprzedawca(b.id).lc - sales.sprzedawca(a.id).lc);
  cache = { at: Date.now(), guild: guild.id, list };
  return list;
}

async function buildLista(guild) {
  const list = (await sprzedawcy(guild)).slice(0, 25);
  if (!list.length) return ui.notice(T().none, 'info');
  return ui.mini(ui.quote(ui.e('arrow'), T().pick), [ui.select('tm:pick', T().placeholder, list.map((m) => ({ label: m.displayName, value: m.id, description: `@${m.user.username}`, plain: true })))]);
}

function buildKarta(member) {
  const s = sales.sprzedawca(member.id);
  const glowa = [
    ui.row(ui.e('arrow'), 'Sprzedawca', `<@${member.id}>`),
    ui.row(ui.e('arrow'), 'Ilość Legitek', ui.code(`${ui.odm(s.lc, 'Legitka', 'Legitki', 'Legitek')}`)),
    ui.row(ui.e('arrow'), 'Kasa Przyjęta', ui.code(ui.kwota(s.kasa))),
    s.oceny ? ui.row(ui.e('arrow'), 'Ocena Obsługi', `${ui.code(ui.stars(Math.round(s.ocena)))} ${ui.code(`${s.ocena.toFixed(1)}/5`)}`) : null,
  ]
    .filter(Boolean)
    .join('\n');
  const ostatnie = s.ostatnie.length
    ? s.ostatnie.map((x, i) => `${i + 1}. ${ui.code(ui.tnij(`${x.ilosc > 1 ? `${x.ilosc}x ` : ''}${x.produkt || 'Produkt'}`, 40))} · ${ui.code(ui.kwota(x.kwota))} · ${data(x.at)}`).join('\n')
    : ui.quote(ui.e('info'), '**Jeszcze** nie ma __legit checków__.');
  return ui.panel({
    title: T().title,
    blocks: [{ text: glowa, thumbnail: member.displayAvatarURL({ extension: 'png', size: 256 }) }, 'sep', `${ui.quote(ui.e('arrow'), '**Ostatnie 5 Legitek:**')}\n${ostatnie}`],
    ephemeral: true,
  });
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'all') {
    await interaction.deferReply({ flags: ui.EPH });
    return interaction.editReply(ui.forEdit(await buildLista(interaction.guild)));
  }
  if (akcja === 'pick') {
    const member = await interaction.guild.members.fetch(interaction.values[0]).catch(() => null);
    if (!member) return interaction.reply(ui.notice('Tej osoby **już nie ma** na serwerze.', 'err'));
    return interaction.reply(buildKarta(member));
  }
  return null;
}

module.exports = { buildTeamPanel, buildLista, buildKarta, sprzedawcy, handle };
