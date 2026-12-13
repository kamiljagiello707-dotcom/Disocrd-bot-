// /setup – tworzy role, kategorie i kanały (jeśli ich brakuje), zapisuje ID w MongoDB i wysyła panele
const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
const structure = require('../config/structure');
const { getConfig, updateConfig } = require('../database/guildConfig');
const { audit } = require('../utils/audit');

const BOT_ALLOW = [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.AddReactions, P.ManageChannels];
const STAFF_ALLOW = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks];

function overwrites(guild, cfgRoles, mode) {
  const everyone = guild.roles.everyone.id;
  const bot = { id: guild.client.user.id, allow: BOT_ALLOW };
  const roleOw = (keys) => keys.map((k) => cfgRoles[k]).filter((id) => id && guild.roles.cache.has(id)).map((id) => ({ id, allow: STAFF_ALLOW }));
  switch (mode) {
    case 'readonly':
      return [{ id: everyone, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads, P.AddReactions] }, bot];
    case 'staff':
      return [{ id: everyone, deny: [P.ViewChannel] }, bot, ...roleOw(['admin', 'exchanger', 'middleman', 'support'])];
    case 'admin':
      return [{ id: everyone, deny: [P.ViewChannel] }, bot, ...roleOw(['admin'])];
    default:
      return undefined; // chat – dziedziczy z kategorii
  }
}

async function runSetup(guild, { createRoles = true, postPanels = true } = {}, actorId) {
  let cfg = await getConfig(guild.id, { fresh: true });
  const report = { roles: [], channels: [], panels: [], skipped: [] };
  const roles = { ...(cfg.roles || {}) };
  const channels = { ...(cfg.channels || {}) };

  if (createRoles) {
    for (const [key, def] of Object.entries(structure.roles)) {
      if (roles[key] && guild.roles.cache.has(roles[key])) continue;
      const r = await guild.roles.create({ name: def.name, color: def.color, reason: 'Exchange Shop – /setup' });
      roles[key] = r.id;
      report.roles.push(def.name);
    }
    // role rang klientów
    const ranks = (cfg.ranks || []).map((x) => ({ ...x }));
    let ranksChanged = false;
    for (const rank of ranks) {
      if (rank.roleId && guild.roles.cache.has(rank.roleId)) continue;
      const r = await guild.roles.create({ name: `${rank.emoji} ${rank.name}`, reason: 'Exchange Shop – ranga klienta' });
      rank.roleId = r.id;
      ranksChanged = true;
      report.roles.push(`${rank.emoji} ${rank.name}`);
    }
    if (ranksChanged) await updateConfig(guild.id, { $set: { ranks } });
  }

  for (const cat of structure.categories) {
    if (channels[cat.key] && guild.channels.cache.get(channels[cat.key])?.type === ChannelType.GuildCategory) continue;
    const c = await guild.channels.create({ name: cat.name, type: ChannelType.GuildCategory, permissionOverwrites: overwrites(guild, roles, cat.mode) });
    channels[cat.key] = c.id;
    report.channels.push(cat.name);
  }

  for (const [key, def] of Object.entries(structure.channels)) {
    if (channels[key] && guild.channels.cache.has(channels[key])) continue;
    const c = await guild.channels.create({
      name: def.name,
      type: ChannelType.GuildText,
      parent: channels[def.category] || null,
      permissionOverwrites: overwrites(guild, roles, def.mode),
      topic: `${def.label} ︲ Exchange Shop`,
    });
    channels[key] = c.id;
    report.channels.push(def.name);
  }

  await updateConfig(guild.id, { $set: { roles, channels } });
  cfg = await getConfig(guild.id, { fresh: true });

  if (postPanels) {
    const { PANELS, postPanel } = require('./panels');
    for (const type of Object.keys(PANELS)) {
      const ref = cfg.panels?.[type];
      const exists = ref?.messageId && (await guild.channels.cache.get(ref.channelId)?.messages.fetch(ref.messageId).catch(() => null));
      if (exists) continue;
      try {
        const msg = await postPanel(guild, type);
        if (msg) report.panels.push(PANELS[type].label);
        else report.skipped.push(PANELS[type].label);
      } catch (e) {
        report.skipped.push(`${PANELS[type].label} (${e.message})`);
      }
    }
  }

  await audit(guild, actorId, '/setup', `Role: ${report.roles.length}, kanały: ${report.channels.length}, panele: ${report.panels.length}`);
  return report;
}

module.exports = { runSetup, overwrites };
