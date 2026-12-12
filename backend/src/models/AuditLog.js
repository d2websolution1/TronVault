const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: ['AUTH', 'WALLET', 'TRANSFER', 'SIMULATOR', 'ADMIN', 'SYSTEM'],
      default: 'SYSTEM'
    },
    actorId: {
      type: String,
      default: null,
      index: true
    },
    actorEmail: {
      type: String,
      default: 'system',
      trim: true
    },
    actorRole: {
      type: String,
      default: 'user'
    },
    target: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'WARNING', 'ERROR'],
      default: 'SUCCESS'
    },
    details: {
      type: String,
      default: ''
    },
    ipAddress: {
      type: String,
      default: ''
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', AuditLogSchema);
