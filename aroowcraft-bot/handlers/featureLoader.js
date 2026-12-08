// Wczytuje funkcje z katalogu features/.
// Każda funkcja to katalog features/<nazwa>/ z plikiem index.js
// (lub pojedynczy plik features/<nazwa>.js).
// Katalogi zaczynające się od "_" lub "." są pomijane (np. features/_template).

const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const logger = require('../utils/logger').child('features');

const FEATURES_DIR = path.join(__dirname, '..', 'features');
const NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

function resolveEntry(entry) {
  const full = path.join(FEATURES_DIR, entry.name);
  if (entry.isDirectory()) {
    const index = path.join(full, 'index.js');
    return fs.existsSync(index) ? index : null;
  }
  return entry.isFile() && entry.name.endsWith('.js') ? full : null;
}

function normalizeFeature(mod, fallbackName, file) {
  const name = mod.name ?? fallbackName;
  if (!NAME_PATTERN.test(name)) {
    throw new Error(`Funkcja "${name}" (${file}): nazwa może zawierać tylko litery, cyfry, "-" i "_".`);
  }
  for (const key of ['commands', 'buttons', 'selectMenus', 'modals', 'events']) {
    if (mod[key] != null && !Array.isArray(mod[key])) {
      throw new Error(`Funkcja "${name}": pole "${key}" musi być tablicą.`);
    }
  }
  return {
    name,
    displayName: mod.displayName ?? name,
    emoji: mod.emoji ?? config.design.headerEmoji,
    commands: mod.commands ?? [],
    buttons: mod.buttons ?? [],
    selectMenus: mod.selectMenus ?? [],
    modals: mod.modals ?? [],
    events: mod.events ?? [],
    intents: mod.intents ?? [],
    partials: mod.partials ?? [],
    init: typeof mod.init === 'function' ? mod.init : null,
    file,
  };
}

function loadFeatures({ silent = false } = {}) {
  if (!fs.existsSync(FEATURES_DIR)) return [];

  const features = [];
  const entries = fs
    .readdirSync(FEATURES_DIR, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('_') && !e.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const file = resolveEntry(entry);
    if (!file) continue;

    const feature = normalizeFeature(require(file), path.basename(entry.name, '.js'), file);
    if (features.some((f) => f.name === feature.name)) {
      throw new Error(`Dwie funkcje mają tę samą nazwę: "${feature.name}".`);
    }
    if (config.features?.[feature.name]?.enabled === false) {
      if (!silent) logger.warn(`Pominięto wyłączoną funkcję: ${feature.name}`);
      continue;
    }
    features.push(feature);
    if (!silent) logger.info(`Wczytano funkcję: ${feature.emoji} ${feature.displayName} (${feature.name})`);
  }

  return features;
}

module.exports = { loadFeatures };
