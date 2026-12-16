// Metody płatności i prowizje (kwoty w groszach).
const config = require('../config');

const metoda = (id) => config.platnosci.find((m) => m.id === id) || null;
const prowizja = (kwota, id) => Math.round(((Number(kwota) || 0) * (metoda(id)?.prowizja || 0)) / 100);
const doZaplaty = (kwota, id) => (Number(kwota) || 0) + prowizja(kwota, id);

module.exports = { metoda, prowizja, doZaplaty };
