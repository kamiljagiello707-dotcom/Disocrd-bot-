// Emotki: e('wallet') → custom emoji z config.json, a jak puste – zwykła emotka z mapy poniżej
const config = require('../core/config');

const ZWYKLE = {
  logo: '💜', arrow: '➡️', cart: '🛒', basket: '🧺', wallet: '👛', user: '👤', users: '👥', gear: '⚙️',
  clock: '🕐', calendar: '📅', star: '⭐', check: '✅', cross: '❌', gift: '🎁', pin: '📌', pencil: '✏️',
  info: 'ℹ️', search: '🔍', money: '💸', ticket: '🎫', lock: '🔒', unlock: '🔓', trophy: '🏆', chart: '📊',
  bell: '🔔', link: '🔗', box: '📦', fire: '🔥', card: '💳', bulb: '💡', crown: '👑', party: '🎉', hand: '👋',
  eyes: '👀', shield: '🛡️', mail: '📩', up: '📈', down: '📉', sparkles: '✨', hourglass: '⏳',
};

// tekst (do treści wiadomości)
function e(key) {
  const v = config.emojis?.[key];
  if (v && String(v).trim()) return String(v).trim();
  return ZWYKLE[key] || key; // jak podano od razu emotkę (np. z produktu) – zwracamy ją
}
// zawsze zwykła emotka (placeholdery menu nie pokazują custom emoji)
const ez = (key) => ZWYKLE[key] || key;

// obiekt emotki do przycisków i opcji menu
function eo(key) {
  const s = e(key);
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  return m ? { id: m[3], name: m[2], animated: Boolean(m[1]) } : { name: s };
}

module.exports = { e, ez, eo, ZWYKLE };
