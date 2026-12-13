const { Events } = require('discord.js');
const reactions = require('../systems/reactions');

module.exports = {
  name: Events.MessageReactionRemove,
  async execute(reaction, user) {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => null);
    if (reaction.message?.partial) await reaction.message.fetch().catch(() => null);
    await reactions.onReaction(reaction);
  },
};
