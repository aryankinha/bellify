const express = require('express');
const router = express.Router();
const songController = require('../controllers/songController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

// GET /api/songs/global - All downloaded songs
router.get('/global', auth, songController.getGlobalSongs);

// POST /api/songs/request
router.post('/request', auth, validate.songRequest, songController.requestSong);

// GET /api/songs/status/:videoId
router.get('/status/:videoId', auth, songController.getSongStatus);

// GET /api/songs/queue
router.get('/queue', auth, songController.getQueueStatus);

module.exports = router;
