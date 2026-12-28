// 🦀 CrabCommunity︲filmy o serwerze z #nasze·filmy (wrzuca je ranga Media przez #panel·media)
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    url: { type: String, required: true, match: /^https:\/\/\S+$/, maxlength: 300 },
    title: { type: String, required: true, maxlength: 100 },
    platform: { type: String, required: true, maxlength: 30 },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, url: 1 }, { unique: true }); // ten sam film tylko raz
schema.index({ guildId: 1, userId: 1, createdAt: -1 });
schema.index({ guildId: 1, messageId: 1 });
module.exports = model('Film', schema);
