const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const homeController = require('../controllers/homeController');

// GET /api/home — personalised home feed
router.get('/', auth, homeController.getHomeFeed);

module.exports = router;
