const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');

/** Wczytuje wszystkie komendy z src/commands. Każdy plik: { data, execute, autocomplete? } */
function loadCommands() {
  const dir = path.join(__dirname, '..', 'commands');
  const commands = new Collection();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const cmd = require(path.join(dir, file));
    if (!cmd?.data?.name || typeof cmd.execute !== 'function') {
      console.warn(`⚠️ Pominięto komendę ${file} (brak data/execute)`);
      continue;
    }
    commands.set(cmd.data.name, cmd);
  }
  return commands;
}

module.exports = { loadCommands };
