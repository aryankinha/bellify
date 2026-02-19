const Song = require('../models/Song');
const Playlist = require('../models/Playlist');
const RecentlyPlayed = require('../models/RecentlyPlayed');
const UserLibrary = require('../models/UserLibrary');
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
  streamUrl:
    song.status === 'ready'
      ? `${config.baseUrl}/audio/${song.filePath}`
      : null,
  createdAt: song.createdAt,
});

const homeController = {
  /**
   * GET /api/home
   * Returns personalised home feed for the authenticated user.
   *
   * Response shape:
   * {
   *   success: true,
   *   data: {
   *     greeting,          // "Good Morning" / "Good Afternoon" / "Good Evening"
   *     userName,          // user's first name (extracted from token / placeholder)
   *     quickAccess,       // [{ type, id, title, subtitle, thumbnail }]  (max 4)
   *     jumpBackIn,        // [formatted songs]                           (max 10)
   *     recommendedArtists,// [{ name, thumbnail, songCount }]            (max 10)
   *     newReleases,       // [formatted songs]                           (max 10)
   *   }
   * }
   */
  getHomeFeed: async (req, res, next) => {
    try {
      const userId = req.userId;

      // ── Parallel queries ───────────────────────────────────────────
      const [
        recentlyPlayedDocs,
        playlists,
        libCount,
        newReleaseSongs,
      ] = await Promise.all([
        // 1. Recently played videoIds (latest 10 unique)
        RecentlyPlayed.find({ userId })
          .sort({ playedAt: -1 })
          .limit(20)
          .select('videoId playedAt')
          .lean(),

        // 2. User's playlists (for quick access)
        Playlist.find({ userId })
          .sort({ createdAt: -1 })
          .limit(4)
          .select('name songs createdAt')
          .lean(),

        // 3. Library count
        UserLibrary.countDocuments({ userId }),

        // 4. New releases – globally latest downloaded songs
        Song.find({ status: 'ready' })
          .sort({ createdAt: -1 })
          .limit(10)
          .select('videoId title thumbnail duration channelTitle status filePath createdAt')
          .lean(),
      ]);

      // ── Jump Back In ───────────────────────────────────────────────
      // Deduplicate videoIds (keep order)
      const seenIds = new Set();
      const uniqueVideoIds = [];
      for (const doc of recentlyPlayedDocs) {
        if (!seenIds.has(doc.videoId)) {
          seenIds.add(doc.videoId);
          uniqueVideoIds.push(doc.videoId);
        }
        if (uniqueVideoIds.length >= 10) break;
      }

      const jumpBackInSongs = await Song.find({
        videoId: { $in: uniqueVideoIds },
        status: 'ready',
      })
        .select('videoId title thumbnail duration channelTitle status filePath createdAt')
        .lean();

      // Preserve the recently-played order
      const songMap = new Map();
      jumpBackInSongs.forEach((s) => songMap.set(s.videoId, s));
      const jumpBackIn = uniqueVideoIds
        .filter((id) => songMap.has(id))
        .map((id) => formatSong(songMap.get(id)));

      // ── Quick Access (2×2 grid) ────────────────────────────────────
      // First item = "Liked Songs" card (or entire library), rest = playlists
      const quickAccess = [];

      if (libCount > 0) {
        // Use the first jumpBackIn thumbnail or a fallback
        quickAccess.push({
          type: 'library',
          id: 'liked',
          title: 'Liked Songs',
          subtitle: `${libCount} songs`,
          thumbnail: jumpBackIn[0]?.thumbnail || null,
        });
      }

      for (const pl of playlists) {
        if (quickAccess.length >= 4) break;
        // Grab thumbnail from the first song in the playlist
        let thumb = null;
        if (pl.songs && pl.songs.length > 0) {
          const firstSong = await Song.findOne({
            videoId: pl.songs[0],
            status: 'ready',
          })
            .select('thumbnail')
            .lean();
          if (firstSong) thumb = firstSong.thumbnail;
        }
        quickAccess.push({
          type: 'playlist',
          id: pl._id,
          title: pl.name,
          subtitle: `${pl.songs?.length || 0} songs`,
          thumbnail: thumb,
        });
      }

      // ── Recommended Artists ────────────────────────────────────────
      // Aggregate distinct artists from downloaded songs, sorted by count
      const artistAgg = await Song.aggregate([
        { $match: { status: 'ready' } },
        {
          $group: {
            _id: '$channelTitle',
            songCount: { $sum: 1 },
            thumbnail: { $first: '$thumbnail' },
          },
        },
        { $sort: { songCount: -1 } },
        { $limit: 10 },
      ]);

      const recommendedArtists = artistAgg.map((a) => ({
        name: a._id,
        thumbnail: a.thumbnail,
        songCount: a.songCount,
      }));

      // ── New Releases ───────────────────────────────────────────────
      const newReleases = newReleaseSongs.map(formatSong);

      // ── Greeting ───────────────────────────────────────────────────
      const hour = new Date().getHours();
      let greeting;
      if (hour < 12) greeting = 'Good Morning';
      else if (hour < 18) greeting = 'Good Afternoon';
      else greeting = 'Good Evening';

      res.json({
        success: true,
        data: {
          greeting,
          quickAccess,
          jumpBackIn,
          recommendedArtists,
          newReleases,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = homeController;
