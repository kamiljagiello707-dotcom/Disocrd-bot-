const fs = require('fs');
const path = require('path');

/** Rejestruje zdarzenia z src/events. Każdy plik: { name, once?, execute(...args, client) } */
function loadEvents(client) {
  const dir = path.join(__dirname, '..', 'events');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const ev = require(path.join(dir, file));
    const run = (...args) =>
      Promise.resolve(ev.execute(...args, client)).catch((e) => console.error(`Zdarzenie ${ev.name} (${file}):`, e));
    if (ev.once) client.once(ev.name, run);
    else client.on(ev.name, run);
  }
}

module.exports = { loadEvents };
