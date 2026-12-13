const { Schema, model } = require('mongoose');

const auditLogSchema = new Schema(
  {
    guildId: { type: String, required: true },
    actorId: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, default: null },
    details: { type: String, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

auditLogSchema.index({ guildId: 1, createdAt: -1 });

module.exports = model('AuditLog', auditLogSchema);
