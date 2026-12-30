const { GhostPing } = require('../db/models');

const ZNIKA_PO = 5000;

async function zniknij(ch, messageId) {
  const ok = await ch.messages.delete(messageId).then(() => true, (err) => err.code === 10008);
  if (ok) await GhostPing.deleteOne({ messageId }).catch(() => {});
}
async function pingnij(ch, { users = [], roles = [] } = {}, ms = ZNIKA_PO) {
  const content = [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');
  if (!content) return null;
  const msg = await ch.send({ content, allowedMentions: { users, roles } }).catch(() => null);
  if (!msg) return null;
  setTimeout(() => zniknij(ch, msg.id), ms).unref?.();
  await GhostPing.create({ guildId: ch.guild.id, channelId: ch.id, messageId: msg.id }).catch(() => {});
  return msg;
}
async function sprzatnij(guild) {
  const stare = await GhostPing.find({ guildId: guild.id, createdAt: { $lte: new Date(Date.now() - 2 * ZNIKA_PO) } }).limit(20).lean();
  for (const p of stare) {
    const ch = await guild.channels.fetch(p.channelId).catch((err) => (err.code === 10003 ? 'brak' : null));
    if (ch === 'brak') await GhostPing.deleteOne({ _id: p._id });
    else if (ch) await zniknij(ch, p.messageId);
  }
}

module.exports = { pingnij, sprzatnij };
