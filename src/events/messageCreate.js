const { Events } = require('discord.js');
const { Task } = require('../models');
const community = require('../systems/community');
const tasks = require('../systems/tasks');
const { getConfig } = require('../database/guildConfig');

// czy są aktywne zadania „wiadomości” – sprawdzamy co minutę zamiast przy każdej wiadomości
const taskCache = new Map(); // guildId → { at, active }
async function hasMessageTasks(guildId) {
  const hit = taskCache.get(guildId);
  if (hit && Date.now() - hit.at < 60_000) return hit.active;
  const active = !!(await Task.exists({ guildId, status: 'active', type: 'messages' }));
  taskCache.set(guildId, { at: Date.now(), active });
  return active;
}

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.inGuild() || message.author.bot || message.webhookId || message.system) return;
    const cfg = await getConfig(message.guildId);
    if (await community.antiSpam(message, cfg)) return;

    const level = await community.grantXp(message, cfg);
    if (level) await community.announceLevel(message, cfg, level);

    if (await hasMessageTasks(message.guildId)) {
      await tasks.addProgress(message.guild, 'messages', message.author.id, 1).catch((e) => console.error('Zadania (wiadomości):', e.message));
    }
  },
};
