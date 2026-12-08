// Transkrypt kanału ticketu jako plik HTML w stylu Discorda.
const { renderPage } = require('../../utils/discordHtml');
const { number } = require('../../utils/format');

const size = (bytes) => (bytes >= 1048576 ? `${number(bytes / 1048576, 1)} MB` : `${number(Math.max(1, Math.round(bytes / 1024)))} KB`);

function buildTranscript(channel, messages) {
  const guild = channel.guild;
  const attachmentByUrl = new Map();
  const ctx = {
    emojiUrl: (id, animated) => `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}`,
    user: (id) => guild.members.cache.get(id)?.displayName ?? channel.client.users.cache.get(id)?.username ?? id,
    role: (id) => { const r = guild.roles.cache.get(id); return { name: r?.name ?? 'rola', color: r?.color || 0x99aab5 }; },
    channel: (id) => guild.channels.cache.get(id)?.name ?? 'kanał',
    mediaUrl: (url) => url,
    file: (url) => attachmentByUrl.get(url) ?? { name: url.replace(/^attachment:\/\//, '').split('/').pop().split('?')[0], size: '' },
  };

  const items = messages.map((m) => {
    const attachments = [...m.attachments.values()].map((a) => ({ name: a.name, url: a.url, size: size(a.size) }));
    attachments.forEach((a) => attachmentByUrl.set(a.url, a));
    const usedInComponents = m.flags?.has?.(1 << 15); // V2: załączniki są pokazane w komponentach
    return {
      author: m.member?.displayName ?? m.author.username,
      color: m.member?.displayHexColor && m.member.displayHexColor !== '#000000' ? m.member.displayHexColor : undefined,
      avatar: m.author.displayAvatarURL({ size: 64, extension: 'png' }),
      bot: m.author.bot,
      timestamp: m.createdAt,
      content: m.content,
      components: m.components.map((c) => c.toJSON()),
      attachments: usedInComponents ? [] : attachments,
    };
  });

  const html = renderPage({ title: `Transkrypt #${channel.name}`, channel: channel.name, messages: items, ctx });
  return Buffer.from(html, 'utf8');
}

module.exports = { buildTranscript };
