// 🍊 OrangeStore︲pomarańczowe emotki: przy starcie bot wgrywa folder emotki/ jako swoje emotki aplikacji
// (działają wtedy na każdym serwerze) i podmienia nimi zwykłe emoji z config.emojis.
// W nazwie emotki siedzi odcisk pliku („or_ticket_3f9a”) – podmieniony obrazek wgrywa się więc sam jako nowa emotka, a stara zostaje,
// żeby wiadomości wysłane wcześniej nie straciły ikonek.
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');
const config = require('./config.js');

const DIR = path.join(__dirname, '..', 'emotki');
const DOMYSLNE = { ...config.emojis }; // zwykłe emoji z configu – tylko je podmieniamy (własne <:x:id> zostają)

const PLIK = (nazwa) => ['gif', 'png'].map((r) => path.join(DIR, `${nazwa}.${r}`)).find((p) => fs.existsSync(p));
const nazwaEmotki = (nazwa, odcisk = '') => `${config.appEmojis.prefix}${nazwa}`.slice(0, 27) + (odcisk && `_${odcisk}`);
// czy to nasza emotka o tym kluczu – obecna albo z wcześniejszej wersji (np. reakcje pod panelem)
const toNasza = (nazwa, klucz) => {
  const baza = nazwaEmotki(config.appEmojis.files[klucz]);
  return nazwa === baza || (String(nazwa).startsWith(`${baza}_`) && /^[0-9a-f]{4}$/.test(nazwa.slice(baza.length + 1)));
};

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
      if (!emoji) {
        const plik = PLIK(plikBaza);
        const nazwa = nazwaEmotki(plikBaza, plik && createHash('sha1').update(fs.readFileSync(plik)).digest('hex').slice(0, 4));
        emoji = istniejace.find((x) => x.name === nazwa);
        if (!emoji && plik) {
          emoji = await client.application.emojis.create({ attachment: plik, name: nazwa }).then(
            (x) => (wgrane += 1) && x,
            (e) => console.error(`⚠️ Emotka ${nazwa}: ${e.message}`),
          );
        }
        if (!emoji) emoji = istniejace.find((x) => toNasza(x.name, klucz)); // nie wyszło → poprzednia wersja tej emotki
        if (!emoji) continue;
      }
      gotowe.set(plikBaza, emoji);
      config.emojis[klucz] = `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`;
      podmienione += 1;
    }
    console.log(`✅ Emotki: ${podmienione} emotek ${config.name} w użyciu${wgrane ? ` (wgrano ${wgrane} nowych)` : ''}`);
  } catch (e) {
    console.error('⚠️ Nie udało się wgrać emotek – bot używa zwykłych emoji:', e.message);
  }
}

module.exports = { syncAppEmojis, toNasza };
