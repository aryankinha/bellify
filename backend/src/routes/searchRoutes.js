const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const validate = require('../middleware/validate');

// GET /api/search?q=keyword          — YouTube search
router.get('/', validate.search, searchController.search);

// GET /api/search/local?q=keyword    — search downloaded songs in DB
router.get('/local', validate.search, searchController.searchLocal);

// GET /api/search/suggestions         — recently downloaded songs
router.get('/suggestions', searchController.getSuggestions);

module.exports = router;
