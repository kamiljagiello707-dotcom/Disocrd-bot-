// Gdzie co jest: kanały, role, panele (z config.json albo z /setup) + uprawnienia zespołu
const { PermissionFlagsBits } = require('./lib');
const config = require('./config');
const client = require('./client');
const { store } = require('./db');
const { isId } = require('./util');

const setup = store('setup', { channels: {}, roles: {}, categories: {}, panels: {}, sticky: {} });

const pick = (group, key) => (isId(config[group]?.[key]) ? config[group][key] : setup.data[group]?.[key]) || null;
const kanalId = (key) => pick('channels', key);
const rolaId = (key) => pick('roles', key);
const kategoriaId = (key) => pick('categories', key);

async function kanal(guild, key) {
  const id = kanalId(key);
  if (!id || !guild) return null;
  return guild.channels.cache.get(id) || guild.channels.fetch(id).catch(() => null);
}

const isAdmin = (member) => Boolean(member?.permissions?.has?.(PermissionFlagsBits.Administrator));
const isStaff = (member) => isAdmin(member) || Boolean(rolaId('support') && member?.roles?.cache?.has?.(rolaId('support')));

function savePanel(key, channelId, messageId) {
  setup.data.panels[key] = { channelId, messageId };
  setup.save();
}
const getPanel = (key) => setup.data.panels[key] || null;
async function refreshPanel(key, payload) {
  const p = getPanel(key);
  if (!p) return false;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  return ch ? ch.messages.edit(p.messageId, payload).then(() => true).catch(() => false) : false;
}

module.exports = { setup, kanalId, rolaId, kategoriaId, kanal, isAdmin, isStaff, savePanel, getPanel, refreshPanel };
