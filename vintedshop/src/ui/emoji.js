// Emotki: e('wallet') → custom emoji z config.json, a jak puste – zwykła emotka z mapy poniżej
const config = require('../core/config');

const ZWYKLE = {
  logo: '🛍️', arrow: '➡️', cart: '🛒', basket: '🧺', wallet: '👛', user: '👤', users: '👥', gear: '⚙️',
  clock: '🕐', calendar: '📅', star: '⭐', check: '✅', cross: '❌', gift: '🎁', pin: '📌', pencil: '✏️',
  info: 'ℹ️', search: '🔍', money: '💸', ticket: '🎫', lock: '🔒', unlock: '🔓', trophy: '🏆', chart: '📊',
  bell: '🔔', link: '🔗', box: '📦', fire: '🔥', card: '💳', bulb: '💡', crown: '👑', party: '🎉', hand: '👋',
  eyes: '👀', shield: '🛡️', mail: '📩', up: '📈', down: '📉', sparkles: '✨', hourglass: '⏳',
  truck: '🚚', tag: '🏷️', ruler: '📏', camera: '📸', heart: '💙', warn: '⚠️', siren: '🚨', ban: '⛔', team: '👥', rules: '📜', wave: '👋', shirt: '👕', handshake: '🤝', question: '❓', return: '↩️', vinted: '🔗',
};

// surowa emotka: custom z config.json albo zwykła z mapy (jak podano od razu emotkę – zwracamy ją)
function raw(key) {
  const v = config.emojis?.[key];
  if (v && String(v).trim()) return String(v).trim();
  return ZWYKLE[key] || key;
}
// tekst (do treści wiadomości): zwykłe emoji w ramce `☁️`, custom <:x:id> bez ramki
function e(key) {
  const s = raw(key);
  if (/^<a?:\w+:\d+>$/.test(s) || config.style?.emojiInCode === false) return s;
  return `\`${s}\``;
}
// zawsze zwykła emotka bez ramki (placeholdery menu nie pokazują custom emoji)
const ez = (key) => ZWYKLE[key] || key;

// obiekt emotki do przycisków i opcji menu
function eo(key) {
  const s = raw(key);
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  return m ? { id: m[3], name: m[2], animated: Boolean(m[1]) } : { name: s };
}

module.exports = { e, ez, eo, raw, ZWYKLE };
