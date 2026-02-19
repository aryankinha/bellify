require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  
  mongodb: {
    uri: process.env.MONGO_URI || 'mongodb://localhost:27017/bellify',
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'change-this-secret',
    expiresIn: '30d',
  },
  
  brevo: {
    apiKey: process.env.BREVO_API_KEY,
    senderEmail: process.env.BREVO_SENDER_EMAIL || 'noreply@bellify.app',
    senderName: process.env.BREVO_SENDER_NAME || 'Bellify',
  },
  
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY,
    searchCacheTTL: 5 * 60 * 1000, // 5 minutes
  },
  
  download: {
    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 2,
    storagePath: process.env.AUDIO_STORAGE_PATH || './storage/audio',
  },
  
  cors: {
    allowedOrigins: process.env.ALLOWED_ORIGINS 
      ? process.env.ALLOWED_ORIGINS.split(',')
      : ['http://localhost:8081'],
  },
};
