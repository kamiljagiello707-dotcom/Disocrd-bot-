// ⚔️ AnarchiaShop︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Price: require('./Price.js'),
  Ticket: require('./Ticket.js'),
  LegitCheck: require('./LegitCheck.js'),
  Counter: require('./Counter.js'),
  PayData: require('./PayData.js'),
  ...require('./Community.js'),
  ...require('./Seller.js'),
  ...require('./Rewards.js'),
  ...require('./Team.js'),
  Application: require('./Application.js'),
};
