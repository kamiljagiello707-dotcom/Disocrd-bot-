// /sprzedawca dodaj | usun – to samo co Panel Ownera → Dodaj / Usuń osobę, tylko szybciej
const { komendaRoli } = require('../modules/team.js');

module.exports = komendaRoli('seller', 'sprzedawca', 'Dodaje albo usuwa sprzedawcę');
