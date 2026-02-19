# Bellify - AI Session Context & Implementation Notes

**Last Updated:** February 16, 2026

---

## 📱 Application Overview

**Bellify** is a music streaming application built with:
- **Frontend:** Expo SDK 54 React Native (development builds, new architecture)
- **Backend:** Node.js + Express + MongoDB Atlas
- **Deployment:** Local Mac via Tailscale Funnel
- **Public API:** https://aryan--macbook-pro.cow-smoot.ts.net

### Tech Stack
- React Native 0.81.5, Expo SDK 54
- React Navigation v7 (Bottom Tabs + Native Stack)
- expo-audio for playback (with lock screen controls)
- expo-navigation-bar for Android immersive mode
- react-native-toast-message for notifications
- MongoDB Atlas (cloud database)
- JWT authentication (header-based, 30-day expiry)
- Email OTP verification via Brevo API
- YouTube Data API v3 for search
- yt-dlp (CLI) for audio download

---

## 🏗️ Architecture & Structure

### Mobile App Structure
```
mobile/
├── App.js                          # Root: providers + immersive mode
├── app.json                        # Expo config
├── src/
│   ├── config.js                   # API URL config, sanitizeUrl, sanitizeSong
│   ├── audio/
│   │   ├── AudioProvider.js        # AudioContext: queue, playback, state
│   │   ├── audioManager.js         # Low-level expo-audio wrapper (singleton)
│   │   └── useAudio.js             # Hook shortcut
│   ├── components/
│   │   ├── home/                   # Home screen components
│   │   ├── library/                # Library screen components
│   │   ├── player/MiniPlayer.js    # Bottom mini player (absolute)
│   │   └── search/SearchItem.js    # Search result component
│   ├── constants/
│   │   ├── layout.js               # MINI_PLAYER_HEIGHT, TAB_BAR_HEIGHT
│   │   ├── LAYOUT_GUIDE.js         # Quick reference
│   │   └── LAYOUT_GUIDE.md         # Detailed layout docs
│   ├── context/
│   │   ├── AuthContext.js          # Auth + cleanup callback registration
│   │   └── LibraryContext.js       # Library songs, saved IDs, optimistic updates
│   ├── hooks/
│   │   ├── useBottomOffset.js      # Scrollable content padding
│   │   ├── useActionButtonOffset.js # Absolute positioned button offset
│   │   └── useDownloadStatus.js    # Download polling (3s interval)
│   ├── navigation/
│   │   ├── TabNavigator.js         # Tabs: Home, Search, Library, Profile
│   │   ├── AuthStack.js            # Landing → Login, Register, VerifyOtp
│   │   └── LibraryStack.js         # Library → PlaylistDetail → AddSongs(modal)
│   ├── screens/
│   │   ├── HomeScreen.js           # Global songs feed
│   │   ├── SearchScreen.js         # YouTube search + download
│   │   ├── LibraryScreen.js        # Personal library + playlists
│   │   ├── PlaylistDetailScreen.js # Playlist songs
│   │   ├── AddSongsToPlaylistScreen.js # Modal: bulk add songs
│   │   ├── PlayerScreen.js         # Full-screen player
│   │   ├── ProfileScreen.js        # Profile + logout
│   │   └── auth/                   # Landing, Login, Register, VerifyOtp
│   ├── services/
│   │   ├── authService.js          # Auth API calls + token management
│   │   ├── homeService.js          # Global songs API
│   │   ├── libraryService.js       # Library CRUD API
│   │   ├── playlistService.js      # Playlist CRUD API
│   │   └── searchService.js        # Search + download API
│   └── utils/toastConfig.js        # Toast styling
```

### Backend Structure
```
backend/
├── src/
│   ├── server.js                  # Express app setup, CORS, static files, routes
│   ├── config/
│   │   ├── index.js               # All config (PORT, JWT, MongoDB, Brevo, YouTube, etc.)
│   │   └── database.js            # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Register(OTP), verifyOtp, resendOtp, login, getMe
│   │   ├── libraryController.js   # getLibrary, searchLibrary, addToLibrary, removeSong
│   │   ├── playlistController.js  # CRUD, addSong, removeSong, bulkAdd, rename
│   │   ├── searchController.js    # YouTube search proxy
│   │   └── songController.js      # globalSongs, requestSong(≤10min), status, queue
│   ├── middleware/
│   │   ├── auth.js                # JWT verification → req.userId
│   │   ├── errorHandler.js        # MongoDB/JWT/generic error formatting
│   │   └── validate.js            # Input validation (register, login, OTP, search, song, playlist)
│   ├── models/
│   │   ├── User.js                # name, email, passwordHash (timestamps)
│   │   ├── TempUser.js            # Same + otp, otpExpires, expiresAt(TTL) + bcrypt pre-save
│   │   ├── Song.js                # videoId, title, thumbnail, duration, channelTitle, status, filePath
│   │   ├── UserLibrary.js         # userId, videoId, addedAt (compound unique index)
│   │   └── Playlist.js            # userId, name, songs[videoId strings]
│   ├── routes/
│   │   ├── index.js               # Mount all route groups
│   │   ├── authRoutes.js          # /api/auth/* (with rate limiters)
│   │   ├── searchRoutes.js        # /api/search
│   │   ├── songRoutes.js          # /api/songs/*
│   │   ├── libraryRoutes.js       # /api/library/*
│   │   └── playlistRoutes.js      # /api/playlists/*
│   ├── services/
│   │   ├── youtubeService.js      # YouTube API search + video details + in-memory cache
│   │   └── downloadQueue.js       # yt-dlp download queue (max 2 concurrent)
│   └── utils/
│       └── emailService.js        # Brevo API: send OTP verification emails
├── storage/audio/                 # Downloaded audio files (<letter>/<videoId>.m4a)
└── .env                           # Environment variables
```

---

## 🔑 Critical Configurations

### Backend `.env`
```bash
PORT=3000
NODE_ENV=development                # MUST be 'production' for release APKs
BASE_URL=                           # MUST be https://aryan--macbook-pro.cow-smoot.ts.net
MONGO_URI=mongodb+srv://...
JWT_SECRET=<secret>
BREVO_API_KEY=<key>                 # Required for email OTP
BREVO_SENDER_EMAIL=noreply@bellify.app
BREVO_SENDER_NAME=Bellify
YOUTUBE_API_KEY=<key>
MAX_CONCURRENT_DOWNLOADS=2
AUDIO_STORAGE_PATH=./storage/audio
```

**🚨 CRITICAL:** `BASE_URL` generates `streamUrl` values in API responses. If not set to the Tailscale URL, mobile apps on physical devices will try to reach `localhost` and fail.

### Mobile `config.js`
```javascript
const PRODUCTION_API_URL = 'https://aryan--macbook-pro.cow-smoot.ts.net';
```

---

## 🎵 Audio Playback Architecture

### Layers
1. **audioManager.js** — Singleton wrapper around `expo-audio`
   - Creates/destroys audio players
   - Configures audio mode (plays in background, silent mode)
   - Handles lock screen controls (title, artist, artwork)
   - Load ID system prevents stale callback execution

2. **AudioProvider.js** — React Context for queue and state
   - Queue types: `library`, `playlist`, `artist`
   - Queue state: `queue[]`, `currentIndex`, `queueType`, `queueSourceId`
   - Playback state: `currentTrack`, `isPlaying`, `position`, `duration`
   - Helper functions: `playFromLibrary()`, `playFromPlaylist()`, `playFromArtist()`
   - Controls: `playNext()`, `playPrevious()`, `togglePlay()`, `seekTo()`
   - Uses `useRef` with `playbackStateRef` for stable callbacks
   - `_isAdvancing` guard prevents double-fire of track end

### Playback Controls
- **Next**: Advances to next song in queue; stops at end
- **Previous (< 3s)**: Goes to previous track
- **Previous (> 3s)**: Restarts current track
- **Track End**: Auto-advances to next song

---

## 🔐 Authentication Flow

1. **Register** → Creates TempUser + sends OTP via Brevo → Navigate to VerifyOtp
2. **Verify OTP** → MongoDB transaction: TempUser → User → Issues JWT
3. **Login** → Verifies credentials → Issues JWT (30-day expiry)
4. **Token** → Stored in AsyncStorage as `userToken`
5. **Logout** → Audio cleanup → Library cleanup → Token removal → Auth screen

---

## 🎨 UI/UX Patterns

- **Background**: `#000` (Black)
- **Primary Accent**: `#1DB954` (Spotify Green)
- **Secondary**: `#282828` (Dark Gray)
- **Text**: `#fff` / `#b3b3b3` / `#888`
- **Tab Bar**: Height 70px, black background
- **Toast**: Top position, offset 60px
- **MiniPlayer**: Absolute positioned above tab bar
- **SafeAreaView**: From `react-native-safe-area-context`
- **Android**: Edge-to-edge, immersive navigation bar

---

## 📡 API Communication

### URL Strategy
- **Dev**: Auto-detects IP from Metro bundler → `http://<ip>:3000`
- **Production APK**: Uses `PRODUCTION_API_URL` constant
- **Emulator**: Android uses `10.0.2.2`, iOS uses `localhost`
- **sanitizeUrl()**: Replaces localhost/127.0.0.1 references with correct host

### Service Layer
All API calls go through service files using native `fetch` (NOT Axios):
- `authService.js` — login, register, verifyOtp, resendOtp, getUserProfile, token management
- `homeService.js` — getGlobalSongs (with AbortController timeout)
- `libraryService.js` — getLibrary, searchLibrary, addToLibrary, removeFromLibrary
- `playlistService.js` — CRUD playlists + add/remove/bulk songs (with request wrapper + timeout)
- `searchService.js` — searchVideos, requestDownload, getDownloadStatus

---

## 🐛 Known Issues & Considerations

### Download System
- Audio downloaded via yt-dlp as m4a (128K quality)
- Files stored at `storage/audio/<firstLetter>/<videoId>.m4a`
- Max duration: **10 minutes** (enforced in songController)
- Status lifecycle: `processing` → `ready` | `failed`
- Frontend polls status every 3 seconds during download

### Android-Specific
- Emulator: `10.0.2.2` to reach host
- Physical device: Uses Metro bundler IP
- APK: Must use production URL
- Immersive mode via expo-navigation-bar

### Tailscale Funnel
- Must be running before APK can connect
- Command: `tailscale funnel 3000`
- Handles TLS termination (no HTTPS in backend)

---

## 📚 Key Dependencies

### Mobile
- `expo` (SDK 54), `react-native` (0.81.5)
- `@react-navigation/bottom-tabs`, `@react-navigation/native` (v7)
- `expo-audio` — Audio playback + lock screen
- `expo-navigation-bar` — Android immersive
- `expo-image` — Optimized images
- `react-native-toast-message` — Notifications
- `@react-native-async-storage/async-storage` — Local storage
- `@react-native-community/slider` — Seek bar
- `react-native-gesture-handler` + `react-native-reanimated` — Gestures

### Backend
- `express` (4.x) — Web framework
- `mongoose` (8.x) — MongoDB ODM
- `jsonwebtoken` — JWT auth
- `bcrypt` — Password hashing
- `cors` — CORS middleware
- `dotenv` — Env variables
- `axios` — YouTube API calls + Brevo API
- `express-rate-limit` — Rate limiting
- **yt-dlp** (CLI, not npm) — YouTube audio download

---

## 📄 Important Files to Check First

1. **Auth Issues**: `context/AuthContext.js`, `middleware/auth.js`, `controllers/authController.js`
2. **Audio Playback**: `audio/AudioProvider.js`, `audio/audioManager.js`
3. **API Config**: `src/config.js` (mobile), `config/index.js` (backend)
4. **Layout**: `constants/LAYOUT_GUIDE.md`, `hooks/useBottomOffset.js`
5. **Downloads**: `controllers/songController.js`, `services/downloadQueue.js`, `hooks/useDownloadStatus.js`
6. **Routes**: `routes/index.js` → all route files

---

## 🆘 Emergency Fixes

| Problem | Solution |
|---------|----------|
| App won't load | `npx expo start --clear` → reinstall deps → `npx expo prebuild --clean` |
| Audio won't play | Check audioManager logs → verify BASE_URL → test streamUrl in browser |
| APK can't connect | Check PRODUCTION_API_URL → verify Tailscale Funnel → curl health endpoint |
| Downloads fail | Check YouTube API key → verify yt-dlp installed → check storage permissions |
| OTP not arriving | Check BREVO_API_KEY → verify sender email → check backend logs |

---

**End of Context Document**

*Updated whenever significant architectural changes, new features, or critical configurations are modified.*
