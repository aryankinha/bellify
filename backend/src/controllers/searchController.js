const youtubeService = require('../services/youtubeService');
const Song = require('../models/Song');
const config = require('../config');

/**
 * Format a song document for API response.
 */
const formatSong = (song) => ({
  videoId: song.videoId,
  title: song.title,
  thumbnail: song.thumbnail,
  duration: song.duration,
  channelTitle: song.channelTitle,
  status: song.status,
  alreadyDownloaded: song.status === 'ready',
  streamUrl: song.status === 'ready' ? `${config.baseUrl}/audio/${song.filePath}` : null,
});

const searchController = {
  /**
   * Search YouTube videos
   */
  search: async (req, res, next) => {
    try {
      const { q } = req.query;

      const results = await youtubeService.search(q);

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Search locally downloaded songs (status = 'ready')
   */
  searchLocal: async (req, res, next) => {
    try {
      const { q } = req.query;
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const songs = await Song.find({
        status: 'ready',
        $or: [
          { title: regex },
          { channelTitle: regex },
        ],
      })
        .sort({ createdAt: -1 })
        .limit(30)
        .select('videoId title thumbnail duration channelTitle status filePath')
        .lean();

      res.json({
        success: true,
        data: songs.map(formatSong),
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get suggestion songs — recently downloaded songs with status 'ready'
   */
  getSuggestions: async (req, res, next) => {
    try {
      const songs = await Song.find({ status: 'ready' })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('videoId title thumbnail duration channelTitle status filePath')
        .lean();

      res.json({
        success: true,
        data: songs.map(formatSong),
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = searchController;
