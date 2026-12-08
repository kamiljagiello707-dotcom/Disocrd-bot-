// Kontekst funkcji – wszystko, czego funkcja potrzebuje do działania.
// Przekazywany jako drugi argument do każdej komendy, przycisku, menu, modala i eventu.

const config = require('../config');
const database = require('../database');
const { createUI } = require('../utils/ui');
const { buildCustomId } = require('../utils/customId');
const logger = require('../utils/logger');

const contexts = new Map();

function createContext(client, feature, { store = true } = {}) {
  const ctx = {
    client,
    config,
    feature,
    name: feature.name,
    settings: config.features?.[feature.name] ?? {},
    db: database.collection(feature.name),
    ui: createUI({ emoji: feature.emoji, title: feature.displayName }),
    customId: (id, ...args) => buildCustomId(feature.name, id, ...args),
    logger: logger.child(feature.name),
  };
  if (store) contexts.set(feature.name, ctx);
  return ctx;
}

// Dostęp do kontekstu innej funkcji (null, gdy funkcja jest wyłączona).
function getContext(name) {
  return contexts.get(name) ?? null;
}

module.exports = { createContext, getContext };
