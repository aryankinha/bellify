# Bellify Backend API Documentation

Base URL: `http://localhost:3000` (development) or `https://api.yourdomain.com` (production)

All protected endpoints require a JWT token in the `Authorization` header:
```
Authorization: Bearer <token>
```

## Authentication

### Register User

**POST** `/api/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Email already registered"
}
```

---

### Login User

**POST** `/api/auth/login`

Login with existing credentials.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

---

### Get Current User

**GET** `/api/auth/me` 🔒

Get the currently authenticated user's information.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "No token provided, authorization denied"
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "User not found"
}
```

---

## Search

### Search YouTube Videos

**GET** `/api/search?q=keyword`

Search for YouTube videos. Results are cached for 5 minutes.

**Query Parameters:**
- `q` (required): Search keyword (minimum 2 characters)

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "videoId": "dQw4w9WgXcQ",
      "title": "Rick Astley - Never Gonna Give You Up",
      "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      "duration": "3:33",
      "channelTitle": "Rick Astley",
      "alreadyDownloaded": false
    }
  ]
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Search query must be at least 2 characters"
}
```

---

## Songs

### Request Song Download

**POST** `/api/songs/request` 🔒

Request a song to be downloaded. Returns immediately while download happens in background.

**Features:**
- ✅ **Duplicate Prevention**: Songs are downloaded only once globally
- ✅ **Idempotent**: Safe to request same song multiple times
- ✅ **Per-User Library**: Automatically adds song to user's library
- ✅ **Smart Detection**: Detects existing downloads and skips re-processing

**Request Body:**
```json
{
  "videoId": "dQw4w9WgXcQ",
  "title": "Rick Astley - Never Gonna Give You Up",
  "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  "duration": "3:33",
  "channelTitle": "Rick Astley"
}
```

**Success Response - New Download (200):**
```json
{
  "success": true,
  "message": "Song request processed",
  "data": {
    "videoId": "dQw4w9WgXcQ",
    "status": "processing"
  }
}
```

**Success Response - Already Downloaded (200):**
```json
{
  "success": true,
  "message": "Song already downloaded",
  "data": {
    "videoId": "dQw4w9WgXcQ",
    "status": "ready"
  }
}
```

**Success Response - Download In Progress (200):**
```json
{
  "success": true,
  "message": "Song download in progress",
  "data": {
    "videoId": "dQw4w9WgXcQ",
    "status": "processing"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Song already exists in your library"
}
```

**Status Values:**
- `processing`: Download in progress
- `ready`: Download complete, ready to stream
- `failed`: Download failed

**Behavior:**
- If song doesn't exist: Creates new download and adds to user library
- If song exists (any status): Skips download, adds to user library if not present
- Multiple requests from same user: Idempotent, no duplicate library entries
- Multiple users requesting same song: Only one download, added to each user's library

---

### Get Song Status

**GET** `/api/songs/status/:videoId` 🔒

Check the download status of a specific song.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "videoId": "dQw4w9WgXcQ",
    "status": "ready",
    "filePath": "d/dQw4w9WgXcQ.m4a"
  }
}
```

---

### Get Queue Status

**GET** `/api/songs/queue` 🔒

Get current download queue status.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "queued": 3,
    "active": 2,
    "maxConcurrent": 2
  }
}
```

---

### Get All Global Songs

**GET** `/api/songs/global?page=1&limit=50` 🔒

Get all songs that have been downloaded (status: ready) across the platform with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "songs": [
      {
        "videoId": "dQw4w9WgXcQ",
        "title": "Rick Astley - Never Gonna Give You Up",
        "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
        "duration": "3:33",
        "channelTitle": "Rick Astley",
        "status": "ready",
        "streamUrl": "http://localhost:3000/audio/d/dQw4w9WgXcQ.m4a",
        "createdAt": "2026-02-13T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 120,
      "pages": 3
    }
  }
}
```

**Notes:**
- Only returns songs with `status: "ready"`
- Shows all platform songs regardless of who downloaded them
- Useful for discovering music available on the platform

---

## Library

### Get User Library

**GET** `/api/library?page=1&limit=20` 🔒

Get user's saved songs with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "songs": [
      {
        "videoId": "dQw4w9WgXcQ",
        "title": "Rick Astley - Never Gonna Give You Up",
        "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
        "duration": "3:33",
        "channelTitle": "Rick Astley",
        "status": "ready",
        "streamUrl": "http://localhost:3000/audio/d/dQw4w9WgXcQ.m4a",
        "addedAt": "2026-02-13T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    }
  }
}
```

---

### Search User Library

**GET** `/api/library/search?q=keyword` 🔒

Search within user's saved songs.

**Query Parameters:**
- `q` (required): Search keyword (minimum 2 characters)

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "videoId": "dQw4w9WgXcQ",
      "title": "Rick Astley - Never Gonna Give You Up",
      "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      "duration": "3:33",
      "channelTitle": "Rick Astley",
      "status": "ready",
      "streamUrl": "http://localhost:3000/audio/d/dQw4w9WgXcQ.m4a"
    }
  ]
}
```

---

### Add Song to Library

**POST** `/api/library` 🔒

Directly add a song to the user's library by videoId. If the song doesn't exist globally, it fetches details from YouTube and initiates download.

**Request Body:**
```json
{
  "videoId": "dQw4w9WgXcQ"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Song added to library",
  "data": {
    "videoId": "dQw4w9WgXcQ",
    "title": "Rick Astley - Never Gonna Give You Up",
    "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    "duration": "3:33",
    "channelTitle": "Rick Astley",
    "status": "processing"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Song already in your library"
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Video not found"
}
```

**Behavior:**
- If song exists globally: Adds to user's library immediately
- If song doesn't exist: Fetches from YouTube API, creates song record, initiates download
- Idempotent: Safe to call multiple times, won't create duplicates
- Uses YouTube Data API v3 to fetch video details

---

### Remove Song from Library

**DELETE** `/api/library/:videoId` 🔒

Remove a song from user's library (does not delete the file).

**Success Response (200):**
```json
{
  "success": true,
  "message": "Song removed from library"
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Song not found in library"
}
```

---

## Playlists

### Create Playlist

**POST** `/api/playlists` 🔒

Create a new playlist.

**Request Body:**
```json
{
  "name": "My Favorites"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Playlist created successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "My Favorites",
    "songs": [],
    "createdAt": "2026-02-13T10:30:00.000Z"
  }
}
```

---

### Get User Playlists

**GET** `/api/playlists` 🔒

Get all playlists created by the user.

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "My Favorites",
      "songCount": 15,
      "createdAt": "2026-02-13T10:30:00.000Z"
    }
  ]
}
```

---

### Get Playlist by ID

**GET** `/api/playlists/:id` 🔒

Get a specific playlist with all song details.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "My Favorites",
    "songs": [
      {
        "videoId": "dQw4w9WgXcQ",
        "title": "Rick Astley - Never Gonna Give You Up",
        "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
        "duration": "3:33",
        "channelTitle": "Rick Astley",
        "status": "ready",
        "streamUrl": "http://localhost:3000/audio/d/dQw4w9WgXcQ.m4a"
      }
    ],
    "createdAt": "2026-02-13T10:30:00.000Z"
  }
}
```

---

### Rename Playlist

**PATCH** `/api/playlists/:id/rename` 🔒

Rename an existing playlist.

**Request Body:**
```json
{
  "name": "My Updated Favorites"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Playlist renamed successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "My Updated Favorites",
    "songs": ["dQw4w9WgXcQ", "abc123def45"],
    "createdAt": "2026-02-13T10:30:00.000Z"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Playlist not found"
}
```

---

### Add Song to Playlist

**POST** `/api/playlists/:id/songs` 🔒

Add a song to a playlist.

**Request Body:**
```json
{
  "videoId": "dQw4w9WgXcQ"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Song added to playlist"
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Song already in playlist"
}
```

---

### Bulk Add Songs to Playlist

**POST** `/api/playlists/:id/songs/bulk` 🔒

Add multiple songs to a playlist in one request. Automatically filters out duplicates.

**Request Body:**
```json
{
  "videoIds": ["dQw4w9WgXcQ", "abc123def45", "xyz789ghi01"]
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "3 songs added to playlist"
}
```

**Success Response (200) - Partial Add:**
```json
{
  "success": true,
  "message": "2 songs added to playlist (1 was already present)"
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "videoIds must be a non-empty array"
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Playlist not found"
}
```

**Notes:**
- Automatically filters out songs already in the playlist
- O(n) duplicate detection using Set
- Returns count of newly added songs
- Maximum recommended batch size: 100 songs

---

### Remove Song from Playlist

**DELETE** `/api/playlists/:id/songs/:videoId` 🔒

Remove a song from a playlist.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Song removed from playlist"
}
```

---

### Delete Playlist

**DELETE** `/api/playlists/:id` 🔒

Delete a playlist (songs remain in library).

**Success Response (200):**
```json
{
  "success": true,
  "message": "Playlist deleted successfully"
}
```

---

## Audio Streaming

### Stream Audio File

**GET** `/audio/:firstLetter/:videoId.m4a`

Stream audio file with HTTP range request support.

**Example:**
```
GET /audio/d/dQw4w9WgXcQ.m4a
```

**Headers:**
- `Range: bytes=0-1023` (optional): Request specific byte range

**Success Response (200 or 206):**
- Content-Type: `audio/mp4`
- Content-Length: File size
- Accept-Ranges: `bytes`

Supports partial content for efficient seeking and streaming.

---

## Health Check

### Server Health

**GET** `/health`

Check if server is running.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-02-13T10:30:00.000Z"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

**Common Status Codes:**
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid/missing token)
- `404` - Not Found
- `500` - Internal Server Error

---

## Rate Limiting

Currently not implemented. Consider adding rate limiting in production:

```bash
npm install express-rate-limit
```

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- JWT tokens expire in 30 days
- Search results are cached for 5 minutes
- Maximum 2 concurrent downloads
- Audio files are stored in m4a format at 128kbps
- Protected endpoints (🔒) require authentication
- **Duplicate Prevention**: Songs are downloaded only once globally, shared across all users
- **Idempotent Operations**: Song requests are safe to repeat, no duplicate library entries created

---

## Example Usage (JavaScript/Fetch)

```javascript
// Register
const response = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123'
  })
});
const { data } = await response.json();
const token = data.token;

// Get current user
const meResponse = await fetch('http://localhost:3000/api/auth/me', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const currentUser = await meResponse.json();

// Search
const searchResponse = await fetch('http://localhost:3000/api/search?q=song');
const searchData = await searchResponse.json();

// Request download
const downloadResponse = await fetch('http://localhost:3000/api/songs/request', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    videoId: 'dQw4w9WgXcQ',
    title: 'Song Title',
    thumbnail: 'https://...',
    duration: '3:33',
    channelTitle: 'Channel'
  })
});
const downloadData = await downloadResponse.json();
// Returns "Song request processed" for new downloads
// Returns "Song already downloaded" if already exists
// Safe to request multiple times - idempotent operation

// Get library
const libraryResponse = await fetch('http://localhost:3000/api/library', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const library = await libraryResponse.json();
```
