// prawy klik na osobę → Apps → Check Seller: to samo co /check, bez kopiowania ID
const { ContextMenuCommandBuilder, ApplicationCommandType } = require('../lib.js');
const checks = require('../modules/checks.js');

module.exports = {
  data: new ContextMenuCommandBuilder().setName('Check Seller').setType(ApplicationCommandType.User),
  execute: (i) => checks.odpowiedz(i, i.targetId),
};
