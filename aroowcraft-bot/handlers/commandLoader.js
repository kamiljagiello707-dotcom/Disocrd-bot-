// Wczytuje komendy ogólne z katalogu commands/ (niezwiązane z żadną funkcją).
// Plik komendy eksportuje: { data, execute(interaction, ctx), autocomplete?, emoji?, title? }

const fs = require('node:fs');
const path = require('node:path');

const COMMANDS_DIR = path.join(__dirname, '..', 'commands');

function loadCoreCommands() {
  if (!fs.existsSync(COMMANDS_DIR)) return [];
  return fs
    .readdirSync(COMMANDS_DIR)
    .filter((file) => file.endsWith('.js') && !file.startsWith('_'))
    .sort()
    .map((file) => {
      const command = require(path.join(COMMANDS_DIR, file));
      if (!command.data || typeof command.execute !== 'function') {
        throw new Error(`commands/${file}: wymagane pola "data" i "execute".`);
      }
      return command;
    });
}

// Komendy wszystkich wczytanych funkcji + komendy ogólne (bez duplikatów).
function collectCommandData(features, coreCommands) {
  const all = [...coreCommands, ...features.flatMap((f) => f.commands)];
  const seen = new Set();
  return all.map(({ data }) => {
    const json = typeof data.toJSON === 'function' ? data.toJSON() : data;
    const key = `${json.type ?? 1}:${json.name}`;
    if (seen.has(key)) throw new Error(`Komenda "${json.name}" jest zdefiniowana więcej niż raz.`);
    seen.add(key);
    return json;
  });
}

module.exports = { loadCoreCommands, collectCommandData };
