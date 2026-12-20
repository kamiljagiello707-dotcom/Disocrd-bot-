// 🎮 TanieGierki︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Ticket: require('./Ticket.js'),
  LegitCheck: require('./LegitCheck.js'),
  Product: require('./Product.js'),
  Counter: require('./Counter.js'),
  ...require('./Seller.js'),
  ...require('./Moderacja.js'),
  ...require('./Spolecznosc.js'),
  ...require('./Sklep.js'),
};
