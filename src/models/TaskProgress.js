const { Schema, model } = require('mongoose');

const taskProgressSchema = new Schema(
  {
    guildId: { type: String, required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    userId: { type: String, required: true },
    value: { type: Number, default: 0, min: 0 },
    completedAt: { type: Date, default: null },
    rewarded: { type: Boolean, default: false },
  },
  { timestamps: true },
);

taskProgressSchema.index({ taskId: 1, userId: 1 }, { unique: true });
taskProgressSchema.index({ guildId: 1, userId: 1 });

module.exports = model('TaskProgress', taskProgressSchema);
