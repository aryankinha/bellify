const UserLibrary = require('../models/UserLibrary');
const Song = require('../models/Song');
const Playlist = require('../models/Playlist');
const RecentlyPlayed = require('../models/RecentlyPlayed');
const config = require('../config');

/**
 * Format a song document into a clean API response object.
 */
const formatSong = (song) => ({
  videoId: song.videoId,
  title: song.title,
  thumbnail: song.thumbnail,
  duration: song.duration,
  channelTitle: song.channelTitle,
  status: song.status,
  streamUrl: song.status === 'ready' ? `${config.baseUrl}/audio/${song.filePath}` : null,
  createdAt: song.createdAt,
});

const libraryController = {
  /**
   * Get user's library with pagination
   */
  getLibrary: async (req, res, next) => {
    try {
      const userId = req.userId;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const skip = (page - 1) * limit;

      // Get user's library entries
      const libraryEntries = await UserLibrary.find({ userId })
        .sort({ addedAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('videoId addedAt')
        .lean();

      // Get song details
      const videoIds = libraryEntries.map(entry => entry.videoId);
      const songs = await Song.find({ videoId: { $in: videoIds }, status: 'ready' })
        .select('videoId title thumbnail duration channelTitle status filePath createdAt')
        .lean();

      // Create a map for quick lookup
      const songMap = new Map();
      songs.forEach(song => {
        songMap.set(song.videoId, song);
      });

      // Format results
      const results = libraryEntries.map(entry => {
        const song = songMap.get(entry.videoId);
        
        if (!song) {
          return null;
        }

        return {
          videoId: song.videoId,
          title: song.title,
          thumbnail: song.thumbnail,
          duration: song.duration,
          channelTitle: song.channelTitle,
          status: song.status,
          streamUrl: song.status === 'ready' ? `${config.baseUrl}/audio/${song.filePath}` : null,
          addedAt: entry.addedAt,
        };
      }).filter(item => item !== null);

      // Get total count
      const total = await UserLibrary.countDocuments({ userId });

      res.json({
        success: true,
        data: {
          songs: results,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Search within user's library
   */
  searchLibrary: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { q } = req.query;

      if (!q || q.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Search query must be at least 2 characters',
        });
      }

      // Get all user's video IDs
      const libraryEntries = await UserLibrary.find({ userId })
        .select('videoId')
        .lean();
      const videoIds = libraryEntries.map(entry => entry.videoId);

      // Search songs
      const songs = await Song.find({
        videoId: { $in: videoIds },
        status: 'ready',
        $or: [
          { title: { $regex: q, $options: 'i' } },
          { channelTitle: { $regex: q, $options: 'i' } },
        ],
      })
        .select('videoId title thumbnail duration channelTitle status filePath')
        .lean();

      // Format results
      const results = songs.map(song => ({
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
        data: results,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Remove song from user's library
   */
  removeSong: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { videoId } = req.params;

      const result = await UserLibrary.deleteOne({ userId, videoId });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Song not found in library',
        });
      }

      res.json({
        success: true,
        message: 'Song removed from library',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Add song to user's library
   * POST /api/library
   * Body: { videoId }
   */
  addToLibrary: async (req, res, next) => {
    try {
        const userId = req.userId;
        const { videoId } = req.body;

        console.log(`Adding to Library - User: ${userId}, VideoID: ${videoId}`);

        if (!videoId) {
            return res.status(400).json({ success: false, message: 'Video ID is required' });
        }

        // Check if song exists in Song collection
        let song = await Song.findOne({ videoId });

        // If not, fetch from YouTube and create
        if (!song) {
             const youtubeService = require('../services/youtubeService');
             const downloadQueue = require('../services/downloadQueue');
             try {
                const details = await youtubeService.getVideoDetails(videoId);
                // Use downloadQueue.addToQueue to create Song AND trigger download
                song = await downloadQueue.addToQueue({
                    videoId: details.videoId,
                    title: details.title,
                    thumbnail: details.thumbnail,
                    duration: details.duration,
                    channelTitle: details.channelTitle,
                });
             } catch (err) {
                 console.error("Error creating song or fetching details:", err);
                 return res.status(500).json({ success: false, message: 'Could not add song to database', error: err.message });
             }
        }

        // Add to UserLibrary using upsert to avoid duplicate key errors
        await UserLibrary.updateOne(
            { userId, videoId },
            { $setOnInsert: { addedAt: new Date() } },
            { upsert: true }
        );

        res.json({ success: true, message: 'Song added to library' });

    } catch (error) {
        next(error);
    }
  },

  /**
   * GET /api/library/overview
   * Unified endpoint returning all Library screen data in one request.
   */
  getOverview: async (req, res, next) => {
    try {
      const userId = req.userId;

      // ── Run independent queries in parallel ──
      const [
        recentEntries,
        libraryEntries,
        playlists,
      ] = await Promise.all([
        // Last 20 recently played
        RecentlyPlayed.find({ userId })
          .sort({ playedAt: -1 })
          .limit(20)
          .select('videoId playedAt')
          .lean(),
        // All user library entries
        UserLibrary.find({ userId })
          .sort({ addedAt: -1 })
          .select('videoId addedAt')
          .lean(),
        // User playlists
        Playlist.find({ userId })
          .sort({ createdAt: -1 })
          .select('name songs createdAt')
          .lean(),
      ]);

      // ── Collect all unique videoIds we need ──
      const recentVideoIds = recentEntries.map(e => e.videoId);
      const libraryVideoIds = libraryEntries.map(e => e.videoId);
      const allVideoIds = [...new Set([...recentVideoIds, ...libraryVideoIds])];

      // ── Single Song lookup for all needed songs ──
      const songs = await Song.find({ videoId: { $in: allVideoIds }, status: 'ready' })
        .select('videoId title thumbnail duration channelTitle status filePath createdAt')
        .lean();
      const songMap = new Map();
      songs.forEach(s => songMap.set(s.videoId, s));

      // ── Build recentlyPlayed (with song details) ──
      const recentlyPlayed = recentEntries
        .map(entry => {
          const song = songMap.get(entry.videoId);
          if (!song) return null;
          return { ...formatSong(song), playedAt: entry.playedAt };
        })
        .filter(Boolean);

      // ── Most recent song ──
      const recentSong = recentlyPlayed.length > 0 ? recentlyPlayed[0] : null;

      // ── Build allSongs (library songs sorted by addedAt DESC) ──
      const allSongs = libraryEntries
        .map(entry => {
          const song = songMap.get(entry.videoId);
          if (!song) return null;
          return { ...formatSong(song), addedAt: entry.addedAt };
        })
        .filter(Boolean);

      // ── Build artistsGrouped (alphabetical SectionList format) ──
      const artistBuckets = {};
      allSongs.forEach(song => {
        const artist = song.channelTitle || 'Unknown Artist';
        if (!artistBuckets[artist]) {
          artistBuckets[artist] = [];
        }
        artistBuckets[artist].push(song);
      });

      const artistsGrouped = Object.keys(artistBuckets)
        .sort((a, b) => a.localeCompare(b))
        .map(artist => ({
          title: artist,
          data: artistBuckets[artist],
        }));

      // ── Format playlists ──
      const formattedPlaylists = playlists.map(p => ({
        id: p._id,
        name: p.name,
        songCount: p.songs.length,
        createdAt: p.createdAt,
      }));

      res.json({
        success: true,
        data: {
          recentSong,
          recentlyPlayed,
          playlists: formattedPlaylists,
          artistsGrouped,
          allSongs,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/library/recently-played
   * Record that a user played a song. Upserts to keep only latest play per song.
   */
  recordRecentlyPlayed: async (req, res, next) => {
    try {
      const userId = req.userId;
      const { videoId } = req.body;

      if (!videoId) {
        return res.status(400).json({ success: false, message: 'videoId is required' });
      }

      // Upsert: update playedAt if already exists, insert if not
      await RecentlyPlayed.updateOne(
        { userId, videoId },
        { $set: { playedAt: new Date() } },
        { upsert: true }
      );

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  },
}
module.exports = libraryController;
