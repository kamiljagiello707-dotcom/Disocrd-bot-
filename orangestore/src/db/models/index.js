// 🍊 OrangeStore︲wszystkie modele w jednym miejscu
module.exports = {
  Guild: require('./Guild.js'),
  Ticket: require('./Ticket.js'),
  LegitCheck: require('./LegitCheck.js'),
  Counter: require('./Counter.js'),
  PayData: require('./PayData.js'),
  ...require('./Community.js'),
  ...require('./Seller.js'),
  ...require('./Rewards.js'),
  ...require('./Item.js'),
  ...require('./Team.js'),
  ...require('./Guard.js'),
  Proposal: require('./Proposal.js'),
  Application: require('./Application.js'),
  Strike: require('./Strike.js'),
  Film: require('./Film.js'),
  Donation: require('./Donation.js'),
};
