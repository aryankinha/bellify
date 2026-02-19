const Playlist = require('../models/Playlist');
const Song = require('../models/Song');
const config = require('../config');

const playlistController = {
  /**
   * Create a new playlist
   */
  createPlaylist: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { name } = req.body;

      const playlist = await Playlist.create({
        userId,
        name: name.trim(),
        songs: [],
      });

      res.status(201).json({
        success: true,
        message: 'Playlist created successfully',
        data: {
          id: playlist._id,
          name: playlist.name,
          songs: [],
          createdAt: playlist.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get user's playlists
   */
  getPlaylists: async (req, res, next) => {
    try {
      const userId = req.userId;

      const playlists = await Playlist.find({ userId })
        .sort({ createdAt: -1 })
        .select('name songs createdAt')
        .lean();

      const results = playlists.map(playlist => ({
        id: playlist._id,
        name: playlist.name,
        songCount: playlist.songs.length,
        createdAt: playlist.createdAt,
      }));

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get playlist by ID with songs
   */
  getPlaylistById: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id } = req.params;

      const playlist = await Playlist.findOne({ _id: id, userId });

      if (!playlist) {
        return res.status(404).json({
          success: false,
          message: 'Playlist not found',
        });
      }

      // Get song details
      const songs = await Song.find({ videoId: { $in: playlist.songs } })
        .select('videoId title thumbnail duration channelTitle status filePath')
        .lean();

      const songDetails = songs.map(song => ({
        videoId: song.videoId,
        title: song.title,
        thumbnail: song.thumbnail,
        duration: song.duration,
        channelTitle: song.channelTitle,
        status: song.status,
        streamUrl: song.status === 'ready' ? `${config.baseUrl}/audio/${song.filePath}` : null,
      }));

      res.json({
        success: true,
        data: {
          id: playlist._id,
          name: playlist.name,
          songs: songDetails,
          createdAt: playlist.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Add song to playlist
   */
  addSongToPlaylist: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id } = req.params;
      const { videoId } = req.body;

      if (!videoId) {
        return res.status(400).json({
          success: false,
          message: 'Video ID is required',
        });
      }

      const playlist = await Playlist.findOne({ _id: id, userId });

      if (!playlist) {
        return res.status(404).json({
          success: false,
          message: 'Playlist not found',
        });
      }

      // Check if song already in playlist
      if (playlist.songs.includes(videoId)) {
        return res.status(400).json({
          success: false,
          message: 'Song already in playlist',
        });
      }

      // Add song
      playlist.songs.push(videoId);
      await playlist.save();

      res.json({
        success: true,
        message: 'Song added to playlist',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Remove song from playlist
   */
  removeSongFromPlaylist: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id, videoId } = req.params;

      const playlist = await Playlist.findOne({ _id: id, userId });

      if (!playlist) {
        return res.status(404).json({
          success: false,
          message: 'Playlist not found',
        });
      }

      // Remove song
      playlist.songs = playlist.songs.filter(song => song !== videoId);
      await playlist.save();

      res.json({
        success: true,
        message: 'Song removed from playlist',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Delete playlist
   */
  deletePlaylist: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id } = req.params;

      const result = await Playlist.deleteOne({ _id: id, userId });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Playlist not found',
        });
      }

      res.json({
        success: true,
        message: 'Playlist deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Rename playlist
   */
  renamePlaylist: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id } = req.params;
      const { name } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ success: false, message: 'Name is required' });
      }

      const playlist = await Playlist.findOneAndUpdate(
        { _id: id, userId },
        { name: name.trim() },
        { new: true }
      );

      if (!playlist) {
        return res.status(404).json({ success: false, message: 'Playlist not found' });
      }

      res.json({ success: true, message: 'Playlist renamed', data: { name: playlist.name } });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Bulk add songs to playlist (prevents duplicates)
   */
  bulkAddSongs: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { id } = req.params;
      const { videoIds } = req.body;

      if (!Array.isArray(videoIds) || videoIds.length === 0) {
        return res.status(400).json({ success: false, message: 'videoIds array is required' });
      }

      const playlist = await Playlist.findOne({ _id: id, userId });
      if (!playlist) {
        return res.status(404).json({ success: false, message: 'Playlist not found' });
      }

      const existing = new Set(playlist.songs);
      const toAdd = videoIds.filter(vid => !existing.has(vid));

      if (toAdd.length > 0) {
        playlist.songs.push(...toAdd);
        await playlist.save();
      }

      res.json({
        success: true,
        message: `${toAdd.length} song(s) added`,
        data: { added: toAdd.length, skipped: videoIds.length - toAdd.length },
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = playlistController;
