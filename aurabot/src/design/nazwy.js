// 🔮 Aurabot︲Odśwież Nazwy: istniejące kanały i kategorie dostają wybrany styl, a słowa zostają te same
const { ChannelType } = require('../lib.js');
const { EMOTKA, zwykle, nazwy, bezOgonkow } = require('../style/symbole.js');
const { KANALY } = require('../kanaly.js');

const T = [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum];
const G = [ChannelType.GuildVoice, ChannelType.GuildStageVoice];
// emotka do kanału, który jeszcze żadnej nie ma
const SLOWA = [['regulamin|rules|zasady', '📜'], ['oglosz|news|info|announc', '📢'], ['weryf|verify', '✅'], ['witam|powit|welcome', '👋'], ['ticket|pomoc|support', '🎫'], ['czat|chat|general|ogoln|glown', '💬'], ['mem', '😂'], ['media|zdj|foto|clip|klip', '📸'], ['komend|bot|cmd', '⌨️'], ['konkurs|giveaway', '🎉'], ['opini|review', '⭐'], ['legit|vouch|lc', '🧾'],
  ['cennik|produkt|sklep|shop|ofert', '🛒'], ['platn|payment', '💳'], ['partner', '🤝'], ['propoz|sugest', '💡'], ['rekrut|podani', '💼'], ['role|ping', '🔔'], ['log', '🗂️'], ['muzyk|music', '🎵'], ['gr[ay]|gaming|game', '🎮'], ['afk', '💤'], ['adm|ekip|staff|zarzad', '🔒'], ['faq|pytan', '❓'], ['zapro|invite', '📨'], ['urodz', '🎂'], ['statyst|stats', '📊'], ['glosow|voice|rozmow|pokoj', '🔊'], ['nauk|szkol', '📚'], ['sztuk|art|rysun', '🎨']];
const dobierz = (n) => { const t = bezOgonkow(n).toLowerCase(); return SLOWA.find(([w]) => new RegExp(w).test(t))?.[1]; };

// „«· 🛒︲Zɑkupy ·»” → ['🛒', 'Zakupy']
function rozbij(nazwa, znane) {
  const emotka = EMOTKA.exec(nazwa)?.[0] || null;
  const licznik = /➔\d+$/.exec(nazwa)?.[0] || '';
  const n = zwykle(nazwa).replace(/➔\d+$/, '').replace(new RegExp(EMOTKA.source, 'gu'), ' ').replace(/[^\p{L}\p{N}#:.!&+ -]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s\-·:]+|[\s\-·:]+$/g, '').trim();
  return { emotka: emotka || znane || dobierz(n), n, licznik };
}
// → [{ id, bylo, bedzie }] tylko dla tych, które się zmienią
function zaplanuj(guild, g, marka) {
  const s = nazwy(marka);
  const funkcja = new Map(Object.entries(g.kanaly || {}).map(([f, id]) => [id, KANALY[f]?.[0]]));
  const uzyte = ['🔹', '🔸', '✨', '📌', '🌟', '🍀', '🎈', '🌙'];
  let nr = 0;
  return [...guild.channels.cache.values()].filter((c) => T.includes(c.type) || G.includes(c.type) || c.type === ChannelType.GuildCategory).sort((a, b) => a.rawPosition - b.rawPosition).map((c) => {
    const { emotka, n, licznik } = rozbij(c.name, funkcja.get(c.id));
    if (!n || /: ?[\d.,]+/.test(c.name)) return null; // same symbole albo licznik statystyk
    const e = emotka || uzyte[(nr += 1) % uzyte.length];
    const bedzie = c.type === ChannelType.GuildCategory ? s.kategoria(e, n) : G.includes(c.type) ? s.glos(e, n) : `${s.kanal(e, n)}${licznik}`;
    return bedzie === c.name ? null : { id: c.id, bylo: c.name, bedzie };
  }).filter(Boolean);
}
module.exports = { zaplanuj, rozbij, dobierz };
