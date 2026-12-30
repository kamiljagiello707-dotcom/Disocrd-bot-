// 🐒 JungleExchange︲WEBHOOK: wiadomość „od klienta” – z jego nickiem i awatarem (legit checki). Jeden webhook na kanał, bot sam go zakłada.
// Brak uprawnienia „Zarządzanie webhookami” albo błąd Discorda → null, a wołający zostawia zwykłą wiadomość.
const config = require('../config.js');

const NAZWA = `${config.name} LC`;
const znane = new Map(); // channelId → webhook
const przeniesione = new Set(); // oryginały, które bot zaraz skasuje (logi serwera ich nie zgłaszają)

async function daj(ch) {
  if (znane.has(ch.id)) return znane.get(ch.id);
  const moje = (await ch.fetchWebhooks()).find((w) => w.owner?.id === ch.client.user.id && w.token);
  const w = moje || (await ch.createWebhook({ name: NAZWA, reason: `${config.name} – legit checki` }));
  znane.set(ch.id, w);
  return w;
}
// Discord nie przyjmie nazwy z „discord” ani „clyde” i dłuższej niż 80 znaków
const nick = (s) => String(s || '').replace(/discord/gi, 'dc').replace(/clyde/gi, 'clyd').trim().slice(0, 80) || 'Klient';

async function jako(ch, member, { content, files = [] }) {
  const wyslij = async () => (await daj(ch)).send({ content, files, username: nick(member.displayName), avatarURL: member.displayAvatarURL({ extension: 'png', size: 256 }), allowedMentions: { parse: [] } });
  try {
    return await wyslij().catch((err) => {
      if (err.code !== 10015) throw err;
      znane.delete(ch.id); // ktoś skasował webhook → robimy nowy
      return wyslij();
    });
  } catch (err) {
    znane.delete(ch.id);
    console.error('⚠️ Webhook LC:', err.message);
    return null;
  }
}

module.exports = { jako, przeniesione };
