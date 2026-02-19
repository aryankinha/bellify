# Bellify Backend

Production-grade Node.js backend for a music streaming mobile app built with Expo.

## Features

- 🔐 User authentication (JWT)
- 🔍 YouTube search proxy
- ⬇️ Non-blocking audio download queue
- 💾 Global song cache (no duplicate downloads)
- 📚 Per-user library management
- 🎵 Playlist support
- 🎧 Efficient audio streaming with range request support
- 🚀 Production-ready architecture

## Tech Stack

- **Node.js** (v18+)
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **bcrypt** - Password hashing
- **jsonwebtoken** - JWT authentication
- **yt-dlp** - YouTube audio extraction
- **ffmpeg** - Audio processing

## Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   │   ├── index.js
│   │   └── database.js
│   ├── models/           # MongoDB models
│   │   ├── User.js
│   │   ├── Song.js
│   │   ├── UserLibrary.js
│   │   └── Playlist.js
│   ├── routes/           # Express routes
│   │   ├── authRoutes.js
│   │   ├── searchRoutes.js
│   │   ├── songRoutes.js
│   │   ├── libraryRoutes.js
│   │   ├── playlistRoutes.js
│   │   └── index.js
│   ├── controllers/      # Request handlers
│   │   ├── authController.js
│   │   ├── searchController.js
│   │   ├── songController.js
│   │   ├── libraryController.js
│   │   └── playlistController.js
│   ├── middleware/       # Express middleware
│   │   ├── auth.js
│   │   ├── validate.js
│   │   └── errorHandler.js
│   ├── services/         # Business logic services
│   │   ├── youtubeService.js
│   │   └── downloadQueue.js
│   └── server.js         # Application entry point
├── storage/
│   └── audio/            # Downloaded audio files
├── .env.example          # Environment variables template
├── .gitignore
└── package.json
```

## Prerequisites

### For macOS (Development)

```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Install MongoDB
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Install yt-dlp
brew install yt-dlp

# Install ffmpeg
brew install ffmpeg
```

### For Fedora/RHEL (Production)

```bash
# Install Node.js
sudo dnf module install nodejs:18

# Install MongoDB
sudo dnf install mongodb mongodb-server
sudo systemctl start mongod
sudo systemctl enable mongod

# Install yt-dlp
sudo dnf install yt-dlp

# Install ffmpeg
sudo dnf install ffmpeg

# Install PM2 globally
sudo npm install -g pm2
```

## Installation

1. **Clone the repository**

```bash
cd backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

```bash
cp .env.example .env
```

Edit `.env` and set your values:

```env
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000

MONGO_URI=mongodb://localhost:27017/bellify

JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

YOUTUBE_API_KEY=your-youtube-api-key-here

MAX_CONCURRENT_DOWNLOADS=2
AUDIO_STORAGE_PATH=./storage/audio

ALLOWED_ORIGINS=http://localhost:8081,exp://192.168.1.100:8081
```

4. **Get YouTube API Key**

- Go to [Google Cloud Console](https://console.cloud.google.com/)
- Create a new project
- Enable YouTube Data API v3
- Create credentials (API Key)
- Copy the API key to `.env`

## Running the Application

### Development Mode

```bash
npm run dev
```

Server will start on `http://localhost:3000` with auto-reload.

### Production Mode

```bash
npm start
```

## API Endpoints

### Authentication

```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me               (protected)
```

### Search

```
GET /api/search?q=keyword
```

### Songs

```
POST /api/songs/request          (protected)
GET /api/songs/status/:videoId   (protected)
GET /api/songs/queue             (protected)
```

### Library

```
GET /api/library                  (protected)
GET /api/library/search?q=query   (protected)
DELETE /api/library/:videoId      (protected)
```

### Playlists

```
POST /api/playlists               (protected)
GET /api/playlists                (protected)
GET /api/playlists/:id            (protected)
POST /api/playlists/:id/songs     (protected)
DELETE /api/playlists/:id/songs/:videoId  (protected)
DELETE /api/playlists/:id         (protected)
```

### Audio Streaming

```
GET /audio/{firstLetter}/{videoId}.m4a
```

Supports HTTP range requests for efficient streaming.

## Production Deployment

### Using PM2

1. **Install PM2 globally**

```bash
sudo npm install -g pm2
```

2. **Start the application**

```bash
pm2 start src/server.js --name bellify-backend
```

3. **Configure PM2 to start on boot**

```bash
pm2 startup
pm2 save
```

4. **Useful PM2 commands**

```bash
pm2 status              # Check status
pm2 logs bellify-backend  # View logs
pm2 restart bellify-backend  # Restart app
pm2 stop bellify-backend    # Stop app
pm2 delete bellify-backend  # Remove from PM2
```

### Using Cloudflare Tunnel

1. **Install cloudflared**

```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# Fedora
sudo dnf install cloudflared
```

2. **Login to Cloudflare**

```bash
cloudflared tunnel login
```

3. **Create a tunnel**

```bash
cloudflared tunnel create bellify-backend
```

4. **Configure the tunnel**

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: <tunnel-id>
credentials-file: /home/user/.cloudflared/<tunnel-id>.json

ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
```

5. **Run the tunnel**

```bash
cloudflared tunnel run bellify-backend
```

6. **Run as a service**

```bash
sudo cloudflared service install
```

## Download Queue System

The download system is fully non-blocking and efficient:

- Uses `child_process.spawn` (not exec/execSync)
- Implements in-memory FIFO queue
- Limits concurrent downloads to MAX 2
- Returns response immediately after adding to queue
- Updates MongoDB when download completes
- Handles errors without crashing

## Security Best Practices

- JWT secret should be strong and unique
- Use HTTPS in production
- Set appropriate CORS origins
- Validate all user input
- Keep dependencies updated
- Use environment variables for secrets
- Never expose MongoDB URI or API keys

## Performance Optimization

- MongoDB indexes on frequently queried fields
- In-memory cache for YouTube search results (5 min TTL)
- Static file serving with cache headers
- Range request support for audio streaming
- Async/await for non-blocking operations
- Limited concurrent downloads to prevent overload

## Troubleshooting

### yt-dlp not found

```bash
which yt-dlp  # Check if installed
sudo npm install -g yt-dlp  # Alternative installation
```

### MongoDB connection failed

```bash
# macOS
brew services restart mongodb-community

# Fedora
sudo systemctl restart mongod
```

### Port already in use

```bash
lsof -ti:3000 | xargs kill -9  # Kill process on port 3000
```

## License

ISC

## Author

Built with ❤️ for Bellify
