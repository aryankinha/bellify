const express = require('express');
const router = express.Router();
const playlistController = require('../controllers/playlistController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

// POST /api/playlists
router.post('/', auth, validate.createPlaylist, playlistController.createPlaylist);

// GET /api/playlists
router.get('/', auth, playlistController.getPlaylists);

// GET /api/playlists/:id
router.get('/:id', auth, playlistController.getPlaylistById);

// POST /api/playlists/:id/songs
router.post('/:id/songs', auth, playlistController.addSongToPlaylist);

// DELETE /api/playlists/:id/songs/:videoId
router.delete('/:id/songs/:videoId', auth, playlistController.removeSongFromPlaylist);

// PATCH /api/playlists/:id/rename
router.patch('/:id/rename', auth, playlistController.renamePlaylist);

// POST /api/playlists/:id/songs/bulk
router.post('/:id/songs/bulk', auth, playlistController.bulkAddSongs);

// DELETE /api/playlists/:id
router.delete('/:id', auth, playlistController.deletePlaylist);

module.exports = router;
