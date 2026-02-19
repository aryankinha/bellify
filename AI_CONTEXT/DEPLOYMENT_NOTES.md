# Deployment Notes

## Backend

### Environment Variables (`.env`)
```bash
# Server
PORT=3000
NODE_ENV=development                    # Set to 'production' for release
BASE_URL=http://localhost:3000          # MUST be Tailscale Funnel URL for production

# MongoDB
MONGO_URI=mongodb+srv://...            # MongoDB Atlas connection string

# Authentication
JWT_SECRET=<strong-secret>

# Brevo (Email OTP)
BREVO_API_KEY=<brevo-api-key>
BREVO_SENDER_EMAIL=noreply@bellify.app
BREVO_SENDER_NAME=Bellify

# YouTube
YOUTUBE_API_KEY=<youtube-api-key>

# Download System
MAX_CONCURRENT_DOWNLOADS=2
AUDIO_STORAGE_PATH=./storage/audio

# CORS
ALLOWED_ORIGINS=http://localhost:8081
```

> **⚠️ CRITICAL**: `BASE_URL` must be set to `https://aryan--macbook-pro.cow-smoot.ts.net` for production. Otherwise, `streamUrl` in API responses will contain `localhost` references that won't work on physical devices.

### System Dependency
- **yt-dlp** must be installed and available in PATH (`brew install yt-dlp` on macOS)

### Build & Run
1. `npm install`
2. **Dev**: `npm run dev` (uses nodemon for auto-reload)
3. **Prod**: `npm start` (uses node directly)

### Hosting (Current)
- Runs on local Mac.
- Exposed via **Tailscale Funnel**: `tailscale funnel 3000`
- Public URL: `https://aryan--macbook-pro.cow-smoot.ts.net`
- No HTTPS config needed in backend (Tailscale handles TLS termination).

---

## Mobile (Expo)

### Configuration
- `src/config.js` contains `PRODUCTION_API_URL` — must match Tailscale Funnel URL.
- `app.json` manages Expo settings, plugins, and permissions.
- `eas.json` contains EAS Build profiles.

### Build & Run
1. `npm install`
2. **Dev Server**: `npx expo start`
3. **Android Dev Build**: `npx expo run:android`
4. **iOS Dev Build**: `npx expo run:ios`
5. **Production APK**: `eas build --profile production --platform android`
6. **Clean Prebuild**: `npx expo prebuild --clean`

### Pre-Build Checklist
- ✅ Set `PRODUCTION_API_URL` in `mobile/src/config.js`
- ✅ Set `BASE_URL` in `backend/.env` to Tailscale Funnel URL
- ✅ Set `NODE_ENV=production` in `backend/.env`
- ✅ Ensure Tailscale Funnel is running (`tailscale funnel 3000`)
- ✅ Test backend reachability: `curl https://aryan--macbook-pro.cow-smoot.ts.net/health`

---

## Database
- **Service**: MongoDB Atlas (cloud-hosted)
- Indexes are defined in Mongoose schemas (auto-created on app start).
- Key indexed fields: `User.email`, `Song.videoId`, `Song.status`, `UserLibrary.{userId,videoId}`, `Playlist.userId`, `TempUser.expiresAt` (TTL).
