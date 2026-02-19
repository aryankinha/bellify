# Bellify Backend - Quick Start Guide

Get your backend running in 5 minutes!

## Prerequisites Check

```bash
# Check Node.js (should be v18+)
node --version

# Check MongoDB
mongod --version

# Check yt-dlp
yt-dlp --version

# Check ffmpeg
ffmpeg -version
```

If any are missing, see [README.md](README.md) for installation instructions.

## Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment

```bash
cp .env.example .env
```

Edit `.env` with your values:
- Set your `JWT_SECRET` (use a random string)
- Add your `YOUTUBE_API_KEY` ([Get one here](https://console.cloud.google.com/))
- Adjust `ALLOWED_ORIGINS` for your frontend URL

### 3. Start MongoDB

**macOS:**
```bash
brew services start mongodb-community
```

**Fedora/Linux:**
```bash
sudo systemctl start mongod
```

### 4. Run the Server

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Server should start on: `http://localhost:3000`

## Test the API

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Should return:
```json
{"success":true,"message":"Server is running","timestamp":"..."}
```

### 2. Register a User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "test123456"
  }'
```

Copy the `token` from the response.

### 3. Search for Music

```bash
curl "http://localhost:3000/api/search?q=lofi"
```

### 4. Request a Download

```bash
curl -X POST http://localhost:3000/api/songs/request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "videoId": "jfKfPfyJRdk",
    "title": "lofi hip hop radio",
    "thumbnail": "https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg",
    "duration": "Live",
    "channelTitle": "Lofi Girl"
  }'
```

### 5. Get Your Library

```bash
curl http://localhost:3000/api/library \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Common Issues

### Port 3000 already in use
```bash
# Find and kill the process
lsof -ti:3000 | xargs kill -9

# Or use a different port in .env
PORT=3001
```

### MongoDB connection failed
```bash
# Check if MongoDB is running
# macOS:
brew services list | grep mongodb

# Linux:
sudo systemctl status mongod
```

### yt-dlp not found
```bash
# macOS:
brew install yt-dlp

# Linux:
sudo pip3 install yt-dlp
```

## Production Deployment

For production deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).

For complete API documentation, see [API.md](API.md).

## Next Steps

1. ✅ Backend is running
2. 📱 Connect your Expo mobile app
3. 🔑 Update CORS origins in `.env` with your app URL
4. 🚀 Deploy to production (see DEPLOYMENT.md)

## Support

Having issues? Check:
- [README.md](README.md) - Full documentation
- [API.md](API.md) - API reference
- [DEPLOYMENT.md](DEPLOYMENT.md) - Deployment guide

---

Happy coding! 🎵
