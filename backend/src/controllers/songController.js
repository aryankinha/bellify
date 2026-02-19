const Song = require('../models/Song');
const UserLibrary = require('../models/UserLibrary');
const downloadQueue = require('../services/downloadQueue');

const songController = {
  /**
   * Get all globally downloaded songs (status: ready)
   */
  getGlobalSongs: async (req, res, next) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const skip = (page - 1) * limit;

      const songs = await Song.find({ status: 'ready' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('videoId title thumbnail duration channelTitle filePath')
        .lean();

      const total = await Song.countDocuments({ status: 'ready' });

      const config = require('../config');
      const results = songs.map(song => ({
        videoId: song.videoId,
        title: song.title,
        thumbnail: song.thumbnail,
        duration: song.duration,
        channelTitle: song.channelTitle,
        streamUrl: `${config.baseUrl}/audio/${song.filePath}`,
      }));

      res.json({
        success: true,
        data: results,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Request a song download
   */
  requestSong: async (req, res, next) => {
    try {
      const { videoId, title, thumbnail, duration, channelTitle } = req.body;
      const userId = req.userId;

      // Validation: Prevent downloads of videos longer than 10 minutes
      const MAX_DURATION_SECONDS = 10 * 60; // 10 minutes
      if (duration > MAX_DURATION_SECONDS) {
        return res.status(400).json({
          success: false,
          message: 'This video is too long. Videos longer than 10 minutes cannot be downloaded to prevent database abuse.',
        });
      }

      // Step 1: Check if song already exists in database
      let song = await Song.findOne({ videoId });

      if (song) {
        // Song already exists - no need to download again
        
        // Add to user's library using upsert (idempotent operation)
        await UserLibrary.updateOne(
          { userId, videoId },
          { $setOnInsert: { addedAt: new Date() } },
          { upsert: true }
        );

        return res.json({
          success: true,
          message: song.status === 'ready' 
            ? 'Song already downloaded' 
            : song.status === 'processing'
            ? 'Song download in progress'
            : 'Song already requested',
          data: {
            videoId: song.videoId,
            status: song.status,
          },
        });
      }

      // Step 2: Song doesn't exist - create and queue for download
      song = await downloadQueue.addToQueue({
        videoId,
        title,
        thumbnail,
        duration,
        channelTitle,
      });

      // Step 3: Add to user library using upsert (idempotent operation)
      await UserLibrary.updateOne(
        { userId, videoId },
        { $setOnInsert: { addedAt: new Date() } },
        { upsert: true }
      );

      res.json({
        success: true,
        message: 'Song request processed',
        data: {
          videoId: song.videoId,
          status: song.status,
        },
      });
    } catch (error) {
      // Handle duplicate key errors gracefully
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'Song already exists in your library',
        });
      }
      
      next(error);
    }
  },

  /**
   * Get song status
   */
  getSongStatus: async (req, res, next) => {
    try {
      const { videoId } = req.params;

      const song = await Song.findOne({ videoId })
        .select('videoId status filePath')
        .lean();

      if (!song) {
        return res.status(404).json({
          success: false,
          message: 'Song not found',
        });
      }

      res.json({
        success: true,
        data: {
          videoId: song.videoId,
          status: song.status,
          filePath: song.filePath,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get download queue status
   */
  getQueueStatus: async (req, res, next) => {
    try {
      const status = downloadQueue.getStatus();

      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = songController;
