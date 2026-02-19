# Mobile App Structure

## Framework
**Expo SDK 54** (React Native 0.81.5) — Development builds, New Architecture enabled

## Directory Structure

```
mobile/
├── App.js                          # Root component with provider hierarchy
├── app.json                        # Expo config (plugins, permissions, icons)
├── eas.json                        # EAS Build profiles
├── package.json
├── src/
│   ├── config.js                   # API URL config, sanitizeUrl, sanitizeSong
│   │
│   ├── audio/
│   │   ├── AudioProvider.js        # AudioContext: queue mgmt, playback state
│   │   ├── audioManager.js         # Low-level expo-audio wrapper (singleton)
│   │   └── useAudio.js             # Hook shortcut for AudioContext
│   │
│   ├── components/
│   │   ├── home/                   # Home screen components
│   │   ├── library/                # Library screen components (3 files)
│   │   ├── player/
│   │   │   └── MiniPlayer.js       # Bottom mini player (absolute positioned)
│   │   └── search/
│   │       └── SearchItem.js       # Search result item component
│   │
│   ├── constants/
│   │   ├── layout.js               # MINI_PLAYER_HEIGHT, TAB_BAR_HEIGHT etc.
│   │   ├── LAYOUT_GUIDE.js         # Quick reference comments
│   │   └── LAYOUT_GUIDE.md         # Detailed layout documentation
│   │
│   ├── context/
│   │   ├── AuthContext.js          # Auth state + cleanup callback registration
│   │   └── LibraryContext.js       # Library songs, saved IDs, optimistic updates
│   │
│   ├── hooks/
│   │   ├── useBottomOffset.js      # Padding for scrollable content
│   │   ├── useActionButtonOffset.js # Offset for absolute positioned buttons
│   │   └── useDownloadStatus.js    # Polls download status every 3 seconds
│   │
│   ├── navigation/
│   │   ├── TabNavigator.js         # Bottom tabs: Home, Search, Library, Profile
│   │   ├── AuthStack.js            # Auth flow: Landing → Login, Register, VerifyOtp
│   │   └── LibraryStack.js         # Library → PlaylistDetail → AddSongsToPlaylist
│   │
│   ├── screens/
│   │   ├── HomeScreen.js           # Global songs feed
│   │   ├── SearchScreen.js         # YouTube search + download
│   │   ├── LibraryScreen.js        # Personal library + playlists list
│   │   ├── PlaylistDetailScreen.js # Playlist songs view
│   │   ├── AddSongsToPlaylistScreen.js # Modal: add library songs to playlist
│   │   ├── PlayerScreen.js         # Full-screen player
│   │   ├── ProfileScreen.js        # User profile + logout
│   │   └── auth/
│   │       ├── LandingScreen.js    # Welcome/landing page
│   │       ├── LoginScreen.js      # Email + password login
│   │       ├── RegisterScreen.js   # Name + email + password registration
│   │       └── VerifyOtpScreen.js  # 6-digit OTP input + resend
│   │
│   ├── services/
│   │   ├── authService.js          # login, register, verifyOtp, resendOtp, getToken, saveToken
│   │   ├── homeService.js          # getGlobalSongs (with abort support)
│   │   ├── libraryService.js       # getLibrary, searchLibrary, addToLibrary, removeFromLibrary
│   │   ├── playlistService.js      # CRUD playlists, add/remove/bulk songs
│   │   └── searchService.js        # searchVideos, requestDownload, getDownloadStatus
│   │
│   └── utils/
│       └── toastConfig.js          # Custom toast notification styling
│
├── components/                      # (Legacy/auto-generated, 9 files)
├── constants/                       # (Legacy, 1 file)
├── hooks/                           # (Legacy, 3 files)
└── android/                         # Native Android project (prebuild output)
```

## Key Libraries
- **React Navigation v7**: Bottom Tabs (`@react-navigation/bottom-tabs`) + Native Stack
- **expo-audio**: Audio playback with lock screen controls
- **expo-image**: Optimized image loading (thumbnails)
- **expo-navigation-bar**: Android immersive mode
- **@react-native-async-storage/async-storage**: JWT token persistence
- **@react-native-community/slider**: Seek bar
- **react-native-toast-message**: Toast notifications (top position, offset 60)
- **react-native-gesture-handler** + **react-native-reanimated**: Gesture support
- **@expo/vector-icons** (Ionicons): Tab bar and UI icons

## Navigation Flow
1. **Auth Stack** (when not authenticated):
   - Landing → Login / Register → VerifyOtp (after register)
2. **App Tabs** (when authenticated):
   - **Home**: Global songs feed
   - **Search**: YouTube search + download requests
   - **Library** (Stack): LibraryMain → PlaylistDetail → AddSongsToPlaylist (modal)
   - **Profile**: User info + logout

## State Management
- **AuthContext**: `isAuthenticated`, `isLoading`, `login(token)`, `logout()`
- **LibraryContext**: `librarySongs`, `savedSongIds`, `isSaved(id)`, `addToLibrary(song)`, `removeFromLibrary(videoId)`, `fetchLibrary()`
- **AudioContext**: `currentTrack`, `isPlaying`, `position`, `duration`, `queue`, `queueType`, `queueSourceId`, `playFromLibrary()`, `playFromPlaylist()`, `playFromArtist()`, `playNext()`, `playPrevious()`, `togglePlay()`, `seekTo()`, etc.
- **Cleanup Pattern**: AudioProvider and LibraryProvider register cleanup callbacks with AuthContext — executed on logout.
