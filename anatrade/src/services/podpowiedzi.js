// 🧨 Anatrade™︲PODPOWIEDZI w komendach: lista filtruje się w trakcie pisania (Discord pokazuje najwyżej 25 pozycji),
// a nazwa wpisana ręcznie, bez klikania w podpowiedź, też działa.
const { bezOgonkow } = require('../style/symbols.js');
const cennik = require('../modules/cennik.js');

const prosto = (s) => bezOgonkow(s).toLowerCase().trim();
// lista: [{ name, value }]
const podpowiedz = (i, lista) => i.respond(lista.filter((p) => prosto(p.name).includes(prosto(i.options.getFocused()))).slice(0, 25));
const wybrane = (lista, wpis) => lista.find((x) => x.value === wpis) || lista.find((x) => prosto(x.name) === prosto(wpis)) || null;
// cenniki do wyboru (kind: 'kurs' = same tryby z kaską)
const cenniki = async (guildId, kind) => (await cennik.lista(guildId, kind ? { kind } : {})).map((p) => ({ name: p.name, value: p.key }));

module.exports = { podpowiedz, wybrane, cenniki };
