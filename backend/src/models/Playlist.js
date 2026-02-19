const mongoose = require('mongoose');

const playlistSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Playlist name is required'],
    trim: true,
    minlength: [1, 'Playlist name must be at least 1 character'],
    maxlength: [100, 'Playlist name cannot exceed 100 characters'],
  },
  songs: [{
    type: String, // videoId
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for faster user playlist queries
playlistSchema.index({ userId: 1 });

module.exports = mongoose.model('Playlist', playlistSchema);
