// Rejestruje zdarzenia z events/*.js oraz zdarzenia funkcji (feature.events).
const fs = require('node:fs');
const path = require('node:path');

function registerEvents(client, context) {
  const dir = path.join(__dirname, '..', 'events');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const event = require(path.join(dir, file));
    client[event.once ? 'once' : 'on'](event.name, (...args) => event.execute(...args, context));
  }
  for (const feature of context.features.values()) {
    for (const [name, fn] of Object.entries(feature.events)) {
      client.on(name, async (...args) => {
        try {
          await fn(...args, context);
        } catch (err) {
          console.error(`[${feature.name}] zdarzenie ${name}:`, err);
        }
      });
    }
  }
}

module.exports = { registerEvents };
