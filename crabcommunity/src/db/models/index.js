// 🦀 CrabCommunity︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Ticket: require('./Ticket.js'),
  Counter: require('./Counter.js'),
  PayData: require('./PayData.js'),
  ...require('./Community.js'),
  ...require('./Activity.js'),
  ...require('./Team.js'),
  Proposal: require('./Proposal.js'),
  Application: require('./Application.js'),
  Strike: require('./Strike.js'),
  Punishment: require('./Punishment.js'),
  Film: require('./Film.js'),
  Donation: require('./Donation.js'),
};
