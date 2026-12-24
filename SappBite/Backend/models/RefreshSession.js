const mongoose = require("mongoose");

const refreshSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    // Random, stable session identifier carried in the refresh token.
    // It lets logout revoke a session even if rotation just replaced its hash.
    sessionId: {
      type: String,
      required: true,
      immutable: true,
      match: /^[A-Za-z0-9_-]{43}$/
    },

    // SHA-256 of the complete refresh token; the raw token is never persisted.
    tokenHash: {
      type: String,
      required: true,
      match: /^[a-f0-9]{64}$/
    },

    expiresAt: {
      type: Date,
      required: true
    },

    revokedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

refreshSessionSchema.index({ sessionId: 1 }, { unique: true });
refreshSessionSchema.index({ tokenHash: 1 }, { unique: true });
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ userId: 1, revokedAt: 1 });

const RefreshSession = mongoose.model("RefreshSession", refreshSessionSchema);

module.exports = RefreshSession;
