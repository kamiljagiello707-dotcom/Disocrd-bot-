const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    settings: { type: Map, of: Schema.Types.Mixed, default: {} },
    ordersClosed: { type: Boolean, default: false },
    katalogSeeded: { type: Boolean, default: false },
    ltcAddress: { type: String, default: '' },
    settleNext: { type: String, default: '' },
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
