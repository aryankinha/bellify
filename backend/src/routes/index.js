const authRoutes = require('./authRoutes');
const searchRoutes = require('./searchRoutes');
const songRoutes = require('./songRoutes');
const libraryRoutes = require('./libraryRoutes');
const playlistRoutes = require('./playlistRoutes');
const homeRoutes = require('./homeRoutes');

module.exports = (app) => {
  app.use('/api/auth', authRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/songs', songRoutes);
  app.use('/api/library', libraryRoutes);
  app.use('/api/playlists', playlistRoutes);
  app.use('/api/home', homeRoutes);
};
