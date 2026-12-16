// log(guild, rodzaj, tytuł, wiersze) → osobny kanał na każdy rodzaj. Zero zdań, same wiersze.
const ui = require('./style/ui');
const ids = require('./ids');

const EMOJI = { tickety: '🎫', transkrypty: '📄', zamowienia: '💵', lc: '✅', oceny: '⭐', powiadomienia: '🔔', system: '🧩' };

/**
 * @param {import('discord.js').Guild} guild
 * @param {string} rodzaj tickety|transkrypty|zamowienia|lc|oceny|powiadomienia|system
 * @param {string} tytul
 * @param {Array<[string,string]>} wiersze [etykieta, wartość]
 * @param {{ files?: any[], thumbnail?: string }} opcje
 */
async function log(guild, rodzaj, tytul, wiersze = [], opcje = {}) {
  try {
    const kanal = ids.kanal(guild, `log_${rodzaj}`);
    if (!kanal) return null;
    const linie = wiersze.filter(Boolean).map(([l, w]) => ui.row(l, w));
    if (!linie.some((l) => l.includes('**Kiedy:**'))) linie.push(ui.row('Kiedy', ui.ts(Date.now(), 'f')));
    const tresc = linie.join('\n');
    const pliki = opcje.files || [];
    const payload = ui.panel({
      title: tytul,
      small: true,
      blocks: [opcje.thumbnail ? { text: tresc, thumbnail: opcje.thumbnail } : tresc, ...pliki.map((f) => ({ plik: f.name }))],
      files: pliki,
      footer: 'Logi',
      emoji: EMOJI[rodzaj] || '📜',
    });
    return await kanal.send(payload);
  } catch (err) {
    console.warn(`[logi] ${rodzaj}: ${err.message}`);
    return null;
  }
}

module.exports = { log };
