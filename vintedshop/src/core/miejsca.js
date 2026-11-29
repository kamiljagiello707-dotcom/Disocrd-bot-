// Gdzie co jest: kanały, role i panele (z config.js albo z /setup)
const { PermissionFlagsBits } = require('./lib');
const config = require('../../config');
const { store } = require('./db');
const { isId } = require('./util');

const setup = store('setup', { channels: {}, roles: {}, categories: {}, panels: {} });

const pick = (group, key) => (isId(config[group]?.[key]) ? config[group][key] : setup.data[group]?.[key]) || null;
const kanalId = (key) => pick('channels', key);
const rolaId = (key) => pick('roles', key);
const kategoriaId = (key) => pick('categories', key);

async function kanal(guild, key) {
  const id = kanalId(key);
  if (!id || !guild) return null;
  return guild.channels.cache.get(id) || guild.channels.fetch(id).catch(() => null);
}

const staffRoleIds = () => [...new Set([rolaId('obsluga'), ...config.staffRoleIds].filter(isId))];
const isAdmin = (member) => Boolean(member?.permissions?.has?.(PermissionFlagsBits.Administrator));
const isStaff = (member) => isAdmin(member) || staffRoleIds().some((r) => member?.roles?.cache?.has?.(r));

// zapamiętane panele (żeby je odświeżać, np. katalog po dodaniu produktu)
function savePanel(key, channelId, messageId) {
  setup.data.panels[key] = { channelId, messageId };
  setup.save();
}
const getPanel = (key) => setup.data.panels[key] || null;

async function refreshPanel(client, key, payload) {
  const p = getPanel(key);
  if (!p) return false;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  if (!ch) return false;
  return ch.messages
    .edit(p.messageId, payload)
    .then(() => true)
    .catch(() => false);
}

module.exports = { setup, kanalId, rolaId, kategoriaId, kanal, staffRoleIds, isAdmin, isStaff, savePanel, getPanel, refreshPanel };
