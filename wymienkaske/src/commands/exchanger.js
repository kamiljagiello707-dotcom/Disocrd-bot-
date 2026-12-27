// /exchanger dodaj | usun | limit – to samo co Panel Ownera, tylko szybciej
const { komendaRoli } = require('../modules/team.js');

module.exports = komendaRoli('seller', 'exchanger', 'Dodaje, usuwa albo zmienia limit exchangera');
