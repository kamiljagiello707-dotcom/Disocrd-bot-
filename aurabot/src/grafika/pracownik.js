// 🔮 Aurabot︲osobny proces od rysowania: dostaje zlecenie, oddaje PNG. Gdyby biblioteka graficzna padła, pada tylko on, a bot działa dalej.
const rysuj = require('./rysuj.js');
process.on('message', ({ id, co, dane }) => {
  let wynik = null;
  try {
    wynik = { ikonka: () => rysuj.ikonka(dane.klucz, dane.paleta), baner: () => rysuj.baner(dane), logo: () => rysuj.logo(dane) }[co]().toString('base64');
  } catch (err) {
    console.error('⚠️ Rysowanie:', err.message);
  }
  process.send({ id, wynik });
});
process.on('disconnect', () => process.exit(0));
