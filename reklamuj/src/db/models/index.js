// 📢 Reklamuj™︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Ticket: require('./Ticket.js'),
  LegitCheck: require('./LegitCheck.js'),
  Counter: require('./Counter.js'),
  ...require('./Ads.js'),
  ...require('./Seller.js'),
  ...require('./Community.js'),
};
