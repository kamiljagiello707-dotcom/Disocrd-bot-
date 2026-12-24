// 🛡️ SecurityMm™︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Ticket: require('./Ticket.js'),
  Deal: require('./Deal.js'),
  LegitCheck: require('./LegitCheck.js'),
  Daily: require('./Daily.js'),
  PayData: require('./PayData.js'),
  Counter: require('./Counter.js'),
  ...require('./Middleman.js'),
  ...require('./Community.js'),
  ...require('./Team.js'),
};
