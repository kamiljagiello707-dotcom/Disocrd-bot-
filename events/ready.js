// Po zalogowaniu: emotki aplikacji, potem zdarzenie botReady dla funkcji (np. wysłanie paneli).
const { Events } = require('discord.js');
const emojis = require('../utils/emojis');
const builder = require('../utils/messageBuilder');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`[bot] Zalogowano jako ${client.user.tag}.`);
    builder.init(client);
    try {
      await emojis.init(client);
    } catch (err) {
      console.warn('[emotki] Używam zapasowych emotek Unicode:', err.message);
    }
    client.emit('botReady', client);
  },
};
