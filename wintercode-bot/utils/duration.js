// Zamiana czasu tekstowego na milisekundy: "30m", "2h", "1d 12h", "1w".

const UNITS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

function parseDuration(input) {
  const text = String(input ?? '').toLowerCase().replace(/\s+/g, '');
  if (!/^(\d+[smhdw])+$/.test(text)) return null;
  let total = 0;
  for (const [, value, unit] of text.matchAll(/(\d+)([smhdw])/g)) total += Number(value) * UNITS[unit];
  return total > 0 ? total : null;
}

module.exports = { parseDuration };
