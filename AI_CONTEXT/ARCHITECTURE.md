# System Architecture

## High-Level Diagram

```mermaid
graph TD
    Client["Mobile App (Expo SDK 54)"]
    Server["Backend Server (Node/Express)"]
    DB[("MongoDB Atlas")]
    YT["YouTube Data API v3"]
    YTDLP["yt-dlp (CLI)"]
    Storage["Local File Storage"]
    Brevo["Brevo Email API"]

    Client -->|REST API Requests| Server
    Server -->|Queries/Updates| DB
    Server -->|JSON Responses| Client
    Server -->|Search Videos| YT
    Server -->|Download Audio| YTDLP
    YTDLP -->|Save .m4a| Storage
    Server -->|Serve Static Audio| Client
    Server -->|Send OTP Emails| Brevo
```

## Architectural Principles

1. **Single Server Monolith**:
    - The backend is a single Node.js Express instance.
    - No microservices. All logic resides in `backend/src/`.

2. **Stateless API**:
    - Authentication via JWT sent in the `Authorization: Bearer <token>` header.
    - No session state, no cookies.

3. **Data Persistence**:
    - **Primary Store**: MongoDB Atlas (cloud).
    - **Audio Storage**: Local filesystem (`backend/storage/audio/<firstLetter>/<videoId>.m4a`).
    - **Caching**: In-memory search cache only (5-min TTL for YouTube search results). No Redis.

4. **Client-Server Communication**:
    - **Protocol**: HTTP/HTTPS (REST).
    - **Format**: JSON.
    - **Audio Streaming**: Static file serving with range request support (`express.static`).
    - **Production URL**: Tailscale Funnel exposes backend on `https://aryan--macbook-pro.cow-smoot.ts.net`.

5. **Download Pipeline**:
    - User searches YouTube → selects song → backend queues download.
    - `yt-dlp` (CLI tool) downloads audio in m4a format (128K quality).
    - Download queue processes max 2 concurrent downloads.
    - Song status lifecycle: `processing` → `ready` | `failed`.

## Provider Hierarchy (Mobile)

```
GestureHandlerRootView
  └── SafeAreaProvider
       └── AuthProvider
            └── LibraryProvider
                 └── AudioProvider
                      └── AppContent (NavigationContainer + MiniPlayer)
```

## Responsibility Boundaries

- **Mobile App**:
    - UI/UX rendering (dark theme, Spotify-style).
    - Client-side validation.
    - JWT token storage (AsyncStorage, key: `userToken`).
    - Audio playback and queue management (expo-audio).
    - URL sanitization (replace localhost refs for physical devices).

- **Backend Server**:
    - Business logic and data validation.
    - MongoDB CRUD operations.
    - JWT authentication & OTP email verification (Brevo).
    - YouTube search (API) and audio download (yt-dlp).
    - Static audio file serving with caching.
    - Rate limiting on auth endpoints.
