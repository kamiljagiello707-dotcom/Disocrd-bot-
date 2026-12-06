// Podpina eventy ogólne (events/) oraz eventy funkcji (features/*/events).

const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger').child('events');

const EVENTS_DIR = path.join(__dirname, '..', 'events');

function bind(client, event, run, label) {
  const listener = async (...args) => {
    try {
      await run(...args);
    } catch (error) {
      logger.error(`Błąd w evencie ${event.name} (${label}):`, error);
    }
  };
  client[event.once ? 'once' : 'on'](event.name, listener);
}

// Event ogólny: { name, once?, execute(client, ...args) }
function loadCoreEvents(client) {
  for (const file of fs.readdirSync(EVENTS_DIR).filter((f) => f.endsWith('.js'))) {
    const event = require(path.join(EVENTS_DIR, file));
    bind(client, event, (...args) => event.execute(client, ...args), file);
  }
}

// Event funkcji: { name, once?, execute(ctx, ...args) }
function bindFeatureEvents(client, feature, ctx) {
  for (const event of feature.events) {
    if (!event.name || typeof event.execute !== 'function') {
      throw new Error(`Funkcja "${feature.name}": każdy event wymaga pól name i execute.`);
    }
    bind(client, event, (...args) => event.execute(ctx, ...args), feature.name);
  }
}

module.exports = { loadCoreEvents, bindFeatureEvents };
