const fs = require('fs');
const path = require('path');

/**
 * Wczytuje obsługę przycisków, menu i formularzy. Każdy plik eksportuje
 * { prefix: 'ex', execute(interaction, { action, args, cfg }) } – customId ma postać "prefix:akcja:arg1:arg2".
 */
function loadFolder(folder) {
  const dir = path.join(__dirname, '..', folder);
  const map = new Map();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const h = require(path.join(dir, file));
    for (const prefix of [].concat(h.prefix)) {
      if (map.has(prefix)) throw new Error(`Prefiks "${prefix}" w ${folder}/${file} jest już używany`);
      map.set(prefix, h);
    }
  }
  return map;
}

function loadComponents() {
  return { buttons: loadFolder('buttons'), selectMenus: loadFolder('selectMenus'), modals: loadFolder('modals') };
}

module.exports = { loadComponents };
