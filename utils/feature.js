// Wspólne narzędzia funkcji: odpowiedzi, role, wysyłka na kanały, reset menu.
const config = require('../config');
const builder = require('./messageBuilder');
const { respond } = require('./respond');
const { isStaff } = require('./permissions');
const { forMessageEdit } = require('./panels');

// Odpowiedzi ephemeral z nazwą funkcji w nagłówku.
function replies(title) {
  return {
    err: (i, text, rows) => respond(i, builder.error(i.guild, text, title, rows)),
    ok: (i, text, rows) => respond(i, builder.success(i.guild, text, title, rows)),
  };
}

const staff = (member) => isStaff(member, config.roles.staff);
const admin = (member) => isStaff(member, config.roles.admin);
const seller = (member) => isStaff(member, config.roles.seller);

// Wysyła wiadomość na kanał z config (puste ID = nic nie robi).
async function sendTo(client, channelId, payload) {
  if (!channelId) return null;
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased?.()) return null;
  return channel.send(payload).catch((e) => { console.warn(`[wysyłka ${channelId}]`, e.message); return null; });
}

// Po wyborze z menu odświeżamy wiadomość, żeby wybór nie zostawał zaznaczony.
async function resetMessage(interaction, payload) {
  await interaction.message?.edit(forMessageEdit(interaction.message, payload)).catch(() => {});
}

// Link do kanału (przycisk-link).
const channelUrl = (guild, channelId) => (guild && channelId ? `https://discord.com/channels/${guild.id}/${channelId}` : null);

// Dzieli listę na strony.
function page(list, index, size) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const p = Math.min(Math.max(0, index), pages - 1);
  return { items: list.slice(p * size, p * size + size), page: p, pages };
}

module.exports = { replies, staff, admin, seller, sendTo, resetMessage, channelUrl, page };
