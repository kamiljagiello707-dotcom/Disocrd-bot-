const { Schema, model } = require('mongoose');

// Liczniki numerów (#0001) – atomowy $inc, więc numery się nie powtarzają
const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

module.exports = model('Counter', counterSchema);
