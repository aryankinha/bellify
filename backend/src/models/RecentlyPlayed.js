const mongoose = require('mongoose');

const recentlyPlayedSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  videoId: {
    type: String,
    required: true,
  },
  playedAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index for efficient per-user recent queries
recentlyPlayedSchema.index({ userId: 1, playedAt: -1 });

// Compound unique-ish: we allow multiple plays of same song,
// but let's cap duplicates — only keep last play per song per user
recentlyPlayedSchema.index({ userId: 1, videoId: 1 });

module.exports = mongoose.model('RecentlyPlayed', recentlyPlayedSchema);
