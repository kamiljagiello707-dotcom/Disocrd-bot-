// /realizator dodaj | usun – osoby od partnerstw (to samo co w Panelu Ownera)
const { komendaRoli } = require('../modules/team.js');

module.exports = komendaRoli('realizator', 'realizator', 'Dodaje albo usuwa realizatora partnerstw');
