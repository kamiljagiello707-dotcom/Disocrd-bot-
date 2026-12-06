// ❄️ WinterCode︲Twoje emotki w kolorach WinterCode: przy starcie bot wgrywa folder emotki/ jako swoje emotki aplikacji
// (działają wtedy na każdym serwerze) i podmienia nimi zwykłe emoji z config.emojis.
const fs = require('fs');
const path = require('path');
const config = require('./config.js');

const DIR = path.join(__dirname, '..', 'emotki');
const DOMYSLNE = { ...config.emojis }; // zwykłe emoji z configu – tylko je podmieniamy (własne <:x:id> zostają)

async function syncAppEmojis(client) {
  const ustaw = config.appEmojis;
  if (!ustaw?.enabled) return;
  try {
    const istniejace = await client.application.emojis.fetch();
    let wgrane = 0;
    let podmienione = 0;
    const gotowe = new Map(); // plik → emotka (kilka kluczy może używać tego samego pliku)
    for (const [klucz, plikBaza] of Object.entries(ustaw.files)) {
      if (config.emojis[klucz] !== DOMYSLNE[klucz] || /^<a?:\w+:\d+>$/.test(config.emojis[klucz] || '')) continue;
      let emoji = gotowe.get(plikBaza);
      const nazwa = `${ustaw.prefix}${plikBaza}`.slice(0, 32);
      if (!emoji) emoji = istniejace.find((x) => x.name === nazwa);
      if (!emoji) {
        const plik = ['gif', 'png'].map((r) => path.join(DIR, `${plikBaza}.${r}`)).find((p) => fs.existsSync(p));
        if (!plik) continue;
        emoji = await client.application.emojis.create({ attachment: plik, name: nazwa }).catch((e) => {
          console.error(`⚠️ Emotka ${nazwa}: ${e.message}`);
          return null;
        });
        if (!emoji) continue;
        wgrane += 1;
      }
      gotowe.set(plikBaza, emoji);
      config.emojis[klucz] = `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`;
      podmienione += 1;
    }
    console.log(`✅ Emotki: ${podmienione} Twoich emotek ${config.name} w użyciu${wgrane ? ` (wgrano ${wgrane} nowych)` : ''}`);
  } catch (e) {
    console.error('⚠️ Nie udało się wgrać emotek – bot używa zwykłych emoji:', e.message);
  }
}

module.exports = { syncAppEmojis };
