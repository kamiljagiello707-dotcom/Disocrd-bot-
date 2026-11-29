// Zespół, zapamiętane panele i prywatne kanały
const { ChannelType, OverwriteType, PermissionFlagsBits } = require('./lib');
const config = require('../../config');
const client = require('./client');
const { store } = require('./db');
const { isId } = require('./util');

const setup = store('setup', { channels: {}, panels: {} });

const staffRoleIds = () => config.staffRoleIds.filter(isId);
const isAdmin = (member) => Boolean(member?.permissions?.has?.(PermissionFlagsBits.Administrator));
const isStaff = (member) => isAdmin(member) || staffRoleIds().some((r) => member?.roles?.cache?.has?.(r));

// panele (żeby je odświeżać – np. statystyki pod panelem „Sprawdź osobę”)
function savePanel(key, channelId, messageId) {
  setup.data.panels[key] = [...(setup.data.panels[key] || []).filter((p) => p.channelId !== channelId), { channelId, messageId }];
  setup.save();
}
async function refreshPanel(key, payload) {
  for (const p of setup.data.panels[key] || []) {
    const ch = await client.channels.fetch(p.channelId).catch(() => null);
    if (ch) await ch.messages.edit(p.messageId, payload).catch(() => {});
  }
}

// prywatny kanał (z config.js albo tworzony raz i zapamiętany)
async function prywatnyKanal(guild, key, nazwa) {
  const id = isId(config.channels[key]) ? config.channels[key] : setup.data.channels[key];
  const found = id && (await guild.channels.fetch(id).catch(() => null));
  if (found) return found;
  const ch = await guild.channels.create({
    name: nazwa,
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: client.user.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
      ...staffRoleIds().map((r) => ({ id: r, type: OverwriteType.Role, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] })),
    ],
  });
  setup.data.channels[key] = ch.id;
  setup.save();
  return ch;
}

module.exports = { setup, staffRoleIds, isAdmin, isStaff, savePanel, refreshPanel, prywatnyKanal };
