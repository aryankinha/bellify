const express = require('express');
const router = express.Router();
const libraryController = require('../controllers/libraryController');
const auth = require('../middleware/auth');

// GET /api/library
router.get('/', auth, libraryController.getLibrary);

// GET /api/library/overview — unified data for Library screen
router.get('/overview', auth, libraryController.getOverview);

// GET /api/library/search?q=keyword
router.get('/search', auth, libraryController.searchLibrary);

// POST /api/library - Add song
router.post('/', auth, libraryController.addToLibrary);

// POST /api/library/recently-played — record a play
router.post('/recently-played', auth, libraryController.recordRecentlyPlayed);

// DELETE /api/library/:videoId
router.delete('/:videoId', auth, libraryController.removeSong);

module.exports = router;
