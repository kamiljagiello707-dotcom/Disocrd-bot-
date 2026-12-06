// Identyfikatory przycisków / menu / modali w formacie:
//   <funkcja>:<id>[:arg1:arg2...]
// Dzięki temu każda interakcja trafia automatycznie do właściwej funkcji.

const SEP = ':';
const MAX_LENGTH = 100;

function buildCustomId(feature, id, ...args) {
  for (const part of [feature, id]) {
    if (!part || String(part).includes(SEP)) {
      throw new Error(`Nieprawidłowa część customId: "${part}" (nie może być pusta ani zawierać "${SEP}")`);
    }
  }
  const customId = [feature, id, ...args.map(String)].join(SEP);
  if (customId.length > MAX_LENGTH) {
    throw new Error(`customId "${customId}" przekracza ${MAX_LENGTH} znaków`);
  }
  return customId;
}

function parseCustomId(customId) {
  const [feature, id, ...args] = String(customId).split(SEP);
  if (!feature || !id) return null;
  return { feature, id, args };
}

module.exports = { buildCustomId, parseCustomId };
