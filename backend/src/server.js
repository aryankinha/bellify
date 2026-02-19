const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const path = require('path');
const config = require('./config');
const connectDB = require('./config/database');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

// Initialize express app
const app = express();
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB().then(async () => {
  // ── Startup cleanup: purge stale / failed songs ──
  try {
    const Song = require('./models/Song');
    const UserLibrary = require('./models/UserLibrary');

    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);

    // Find songs stuck in processing (>10 min) or failed
    const staleSongs = await Song.find({
      $or: [
        { status: 'failed' },
        { status: 'processing', createdAt: { $lt: tenMinAgo } },
      ],
    }).select('videoId').lean();

    if (staleSongs.length > 0) {
      const staleIds = staleSongs.map(s => s.videoId);
      await Song.deleteMany({ videoId: { $in: staleIds } });
      await UserLibrary.deleteMany({ videoId: { $in: staleIds } });
      console.log(`Startup cleanup: removed ${staleIds.length} stale song(s)`);
    }
  } catch (err) {
    console.error('Startup cleanup error:', err.message);
  }
});

// ── Security headers ──
app.use(helmet());

// ── Response compression ──
app.use(compression());

// CORS configuration
// const corsOptions = {
//   origin: config.nodeEnv === 'production'
//     ? config.cors.allowedOrigins
//     : '*',
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization'],
// };
// app.use(cors(corsOptions));

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parser middleware (with safe payload size limits)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Static file serving for audio files (with range request support)
app.use('/audio', express.static(config.download.storagePath, {
  maxAge: '1d',
  etag: true,
  acceptRanges: true,
}));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// API routes
routes(app);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const PORT = config.port;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);
  process.exit(1);
});

module.exports = app;
