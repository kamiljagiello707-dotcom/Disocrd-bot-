const { Schema, model } = require('mongoose');

const reviewSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    userId: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    content: { type: String, required: true, minlength: 3, maxlength: 1000 },
    suggestion: { type: String, maxlength: 500, default: '' },
    messageId: { type: String, default: null },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

reviewSchema.index({ guildId: 1, number: 1 }, { unique: true });
reviewSchema.index({ guildId: 1, userId: 1, createdAt: -1 });

module.exports = model('Review', reviewSchema);
