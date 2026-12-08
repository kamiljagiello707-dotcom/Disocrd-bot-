// Funkcja: Zaznacz role – użytkownik sam wybiera role powiadomień (wybór przełącza rolę).
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { canManageRole } = require('../../utils/permissions');
const { replies, resetMessage } = require('../../utils/feature');

const TITLE = 'Zaznacz role';
const { err, ok } = replies(TITLE);
const cfg = () => config.roleSelect;
const configured = () => cfg().roles.filter((r) => r.roleId);

function panel(guild) {
  const roles = configured();
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':dzwonek:', 'Nie chcesz przegapić **dostaw** i **promocji**?'),
      f.line(':strzalka_prawo:', '__Zaznacz__ role – ponowny wybór zdejmuje rolę.'),
    ].join('\n')],
    image: cfg().banner,
    rows: roles.length ? [ui.selectRow({
      id: 'zaznaczrole:pick', min: 1, max: roles.length,
      options: roles.map((r) => ({ value: r.roleId, text: r.label, description: r.description, icon: r.icon })),
    })] : undefined,
  });
}

async function pick(interaction) {
  const added = [];
  const removed = [];
  const failed = [];
  for (const roleId of interaction.values) {
    const role = interaction.guild.roles.cache.get(roleId);
    if (!configured().some((r) => r.roleId === roleId) || !role || !canManageRole(interaction.guild, role)) { failed.push(roleId); continue; }
    if (interaction.member.roles.cache.has(roleId)) { await interaction.member.roles.remove(roleId, 'Zaznacz role'); removed.push(roleId); } else { await interaction.member.roles.add(roleId, 'Zaznacz role'); added.push(roleId); }
  }
  if (!added.length && !removed.length) await err(interaction, 'Bot nie może zmienić tych ról. Przekaż to administracji.');
  else {
    const parts = [];
    if (added.length) parts.push(`dodano ${added.map((id) => `<@&${id}>`).join(', ')}`);
    if (removed.length) parts.push(`zdjęto ${removed.map((id) => `<@&${id}>`).join(', ')}`);
    await ok(interaction, `Gotowe: ${parts.join(', ')}.`);
  }
  return resetMessage(interaction, panel(interaction.guild));
}

module.exports = {
  name: 'zaznaczrole',
  title: TITLE,
  views: { panel },
  commands: [],
  interactions: { pick },
  events: { botReady: (client) => ensurePanel(client, { key: 'zaznaczrole', channelId: cfg().panelChannelId, payload: panel }) },
};
