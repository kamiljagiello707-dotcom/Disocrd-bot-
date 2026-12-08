// Wczytuje funkcje z features/<nazwa>/index.js. Nowa funkcja = nowy folder, bez zmian w reszcie bota.
// Każda funkcja eksportuje { name, commands, interactions, events }.
const fs = require('node:fs');
const path = require('node:path');

const FEATURES_DIR = path.join(__dirname, '..', 'features');

function loadFeatures() {
  const features = new Map();
  for (const dir of fs.readdirSync(FEATURES_DIR, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const file = path.join(FEATURES_DIR, dir.name, 'index.js');
    if (!fs.existsSync(file)) continue;
    const feature = require(file);
    if (!feature.name) throw new Error(`Funkcja ${dir.name} nie ma pola name.`);
    if (features.has(feature.name)) throw new Error(`Powtórzona nazwa funkcji: ${feature.name}`);
    features.set(feature.name, {
      commands: [],
      interactions: {},
      events: {},
      ...feature,
    });
  }
  return features;
}

// Mapa nazwa komendy → { feature, command }.
function collectCommands(features) {
  const map = new Map();
  for (const feature of features.values()) {
    for (const command of feature.commands) {
      const name = command.data.name;
      if (map.has(name)) throw new Error(`Powtórzona komenda: /${name}`);
      map.set(name, { feature, command });
    }
  }
  return map;
}

module.exports = { loadFeatures, collectCommands };
