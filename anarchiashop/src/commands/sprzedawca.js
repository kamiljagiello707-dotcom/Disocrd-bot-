// /sprzedawca dodaj | usun | limit – to samo co Panel Ownera, tylko szybciej
const { komendaRoli } = require('../modules/team.js');

module.exports = komendaRoli('seller', 'sprzedawca', 'Dodaje, usuwa albo zmienia limit sprzedawcy');
