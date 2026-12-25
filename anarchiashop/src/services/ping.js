// ⚔️ AnarchiaShop︲PING, KTÓRY ZNIKA: powiadomienie dochodzi do każdego, a po chwili wiadomość z pingiem znika i kanał zostaje czysty
const ZNIKA_PO = 5000;

async function pingnij(ch, { users = [], roles = [] } = {}) {
  const content = [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');
  if (!content) return;
  const msg = await ch.send({ content, allowedMentions: { users, roles } }).catch(() => null);
  if (msg) setTimeout(() => msg.delete().catch(() => {}), ZNIKA_PO).unref?.();
}

module.exports = { pingnij };
