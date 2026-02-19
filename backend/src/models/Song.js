const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  videoId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
  },
  thumbnail: {
    type: String,
    required: true,
  },
  duration: {
    type: String,
    required: true,
  },
  channelTitle: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['processing', 'ready', 'failed'],
    default: 'processing',
  },
  filePath: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for efficient queries
songSchema.index({ status: 1 });
songSchema.index({ createdAt: -1 });
songSchema.index({ channelTitle: 1 });

// Compound index for common query: status + createdAt (used in home, search, songs)
songSchema.index({ status: 1, createdAt: -1 });

// Text index for regex search on title and channelTitle
songSchema.index({ title: 'text', channelTitle: 'text' });

module.exports = mongoose.model('Song', songSchema);
