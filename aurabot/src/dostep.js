// 🔮 Aurabot︲kto co może: panel bota = Zarządzanie serwerem, obsługa ticketów = role ekipy z tego serwera
const { PermissionFlagsBits: P } = require('./lib.js');
const { POZIOMY } = require('./kanaly.js');
const zarzadza = (m) => Boolean(m?.permissions?.has?.(P.ManageGuild) || m?.permissions?.has?.(P.Administrator));
const wlasciciel = (m) => m?.guild?.ownerId === m?.id;
// ekipa(member, g, 'mod') = mod albo wyżej
const ekipa = (m, g, od = 'pomoc') => zarzadza(m) || Object.entries(g.ekipa || {}).some(([id, p]) => POZIOMY.indexOf(p) <= POZIOMY.indexOf(od) && m?.roles?.cache?.has(id));
module.exports = { zarzadza, wlasciciel, ekipa };
