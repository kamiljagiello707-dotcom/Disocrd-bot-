// Drobne narzędzia wspólne dla funkcji.

const SNOWFLAKE = /^\d{17,20}$/;

/** Pobiera kanał tekstowy po ID; zwraca null, gdy ID jest puste / błędne / kanał nie istnieje. */
async function fetchChannel(client, id) {
  if (!SNOWFLAKE.test(String(id ?? ''))) return null;
  try {
    const channel = await client.channels.fetch(id);
    return channel?.isTextBased() ? channel : null;
  } catch {
    return null;
  }
}

/** Podmienia zmienne {nazwa} w tekście lub tablicy linii. */
function fillTemplate(template, vars) {
  const text = Array.isArray(template) ? template.join('\n') : String(template ?? '');
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

const isSnowflake = (id) => SNOWFLAKE.test(String(id ?? ''));
const timestamp = (ms = Date.now(), style = 'f') => `<t:${Math.floor(ms / 1000)}:${style}>`;

module.exports = { fetchChannel, fillTemplate, isSnowflake, timestamp };
