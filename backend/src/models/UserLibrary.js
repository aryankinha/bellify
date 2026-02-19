const mongoose = require('mongoose');

const userLibrarySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  videoId: {
    type: String,
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound unique index to prevent duplicate entries
userLibrarySchema.index({ userId: 1, videoId: 1 }, { unique: true });

// Index for faster user library queries
userLibrarySchema.index({ userId: 1, addedAt: -1 });

module.exports = mongoose.model('UserLibrary', userLibrarySchema);
