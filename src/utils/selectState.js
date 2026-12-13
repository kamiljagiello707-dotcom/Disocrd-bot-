/**
 * Odczytuje wybrane wartości z menu w wiadomości (opcje oznaczone jako default).
 * Dzięki temu wieloetapowe formularze nie wymagają pamięci – stan jest w samej wiadomości.
 */
function readDefaults(message, prefix) {
  const out = {};
  for (const r of message?.components || []) {
    for (const c of r.components || []) {
      const id = c.customId ?? c.data?.custom_id;
      if (!id || !id.startsWith(prefix)) continue;
      const opts = c.options ?? c.data?.options ?? [];
      const opt = opts.find((o) => o.default);
      if (opt) out[id.slice(prefix.length)] = opt.value;
    }
  }
  return out;
}

module.exports = { readDefaults };
