# API Contract

## Base URL
- **Development**: `http://<local-ip>:3000/api` (auto-detected from Metro bundler)
- **Production**: `https://aryan--macbook-pro.cow-smoot.ts.net/api` (Tailscale Funnel)

## Response Format
All API responses follow this standard JSON structure:

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description string"
}
```

## Common Status Codes
- `200 OK`: Successful request.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Validation failed or duplicate resource.
- `401 Unauthorized`: Missing, invalid, or expired JWT token.
- `404 Not Found`: Resource does not exist.
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Server Error`: Server-side exception.

## Authentication Headers
Protected routes require:
```
Authorization: Bearer <token>
```

## Health Check
- `GET /health` — Returns `{ success: true, message: "Server is running" }` (no auth required)

---

## Auth Endpoints (`/api/auth`)

| Method | Endpoint | Auth | Rate Limited | Description |
|--------|----------|------|-------------|-------------|
| POST | `/register` | ❌ | ✅ 5/15min | Register → sends OTP email |
| POST | `/verify-otp` | ❌ | ✅ 10/15min | Verify OTP → create user → return JWT |
| POST | `/resend-otp` | ❌ | ✅ 10/15min | Resend OTP for pending registration |
| POST | `/login` | ❌ | ❌ | Login → return JWT |
| GET | `/me` | ✅ | ❌ | Get current user profile |

### Register — `POST /api/auth/register`
**Body**: `{ name, email, password, confirmPassword }`  
**Response**: `{ success: true, message: "Verification code sent to your email" }`

### Verify OTP — `POST /api/auth/verify-otp`
**Body**: `{ email, otp }` (6-digit string)  
**Response**: `{ success: true, data: { token, user: { id, name, email } } }`

### Resend OTP — `POST /api/auth/resend-otp`
**Body**: `{ email }`  
**Response**: `{ success: true, message: "A new verification code has been sent" }`

### Login — `POST /api/auth/login`
**Body**: `{ email, password }`  
**Response**: `{ success: true, data: { token, user: { id, name, email } } }`

### Get Me — `GET /api/auth/me`
**Response**: `{ success: true, data: { id, name, email } }`

---

## Search Endpoints (`/api/search`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/?q=keyword` | ❌ | Search YouTube videos |

**Response data** (array):
```json
[{
  "videoId": "abc123",
  "title": "Song Title",
  "thumbnail": "https://i.ytimg.com/...",
  "duration": "4:13",
  "channelTitle": "Artist Name",
  "alreadyDownloaded": false
}]
```

---

## Song Endpoints (`/api/songs`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/global?page=1&limit=50` | ✅ | Get all downloaded songs (status: ready) |
| POST | `/request` | ✅ | Request song download |
| GET | `/status/:videoId` | ✅ | Get song download status |
| GET | `/queue` | ✅ | Get download queue status |

### Request Song — `POST /api/songs/request`
**Body**: `{ videoId, title, thumbnail, duration, channelTitle }`  
**Validation**: Duration must be ≤ 10 minutes (600 seconds)  
**Response**: `{ success: true, data: { videoId, status } }`

### Global Songs Response:
```json
{
  "success": true,
  "data": [{ "videoId", "title", "thumbnail", "duration", "channelTitle", "streamUrl" }],
  "pagination": { "page": 1, "limit": 50, "total": 100, "pages": 2 }
}
```

---

## Library Endpoints (`/api/library`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/?page=1&limit=20` | ✅ | Get user's library (paginated) |
| GET | `/search?q=keyword` | ✅ | Search within user's library |
| POST | `/` | ✅ | Add song to library |
| DELETE | `/:videoId` | ✅ | Remove song from library |

### Add to Library — `POST /api/library`
**Body**: `{ videoId }`  
**Behavior**: If song doesn't exist in Song collection, fetches from YouTube API and triggers download.

### Library Song Response Format:
```json
{
  "videoId": "abc123",
  "title": "Song Title",
  "thumbnail": "https://...",
  "duration": "4:13",
  "channelTitle": "Artist Name",
  "status": "ready",
  "streamUrl": "https://base-url/audio/a/abc123.m4a",
  "addedAt": "2026-02-14T..."
}
```

---

## Playlist Endpoints (`/api/playlists`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | ✅ | Create playlist |
| GET | `/` | ✅ | Get user's playlists |
| GET | `/:id` | ✅ | Get playlist with songs |
| POST | `/:id/songs` | ✅ | Add single song to playlist |
| POST | `/:id/songs/bulk` | ✅ | Bulk add songs to playlist |
| DELETE | `/:id/songs/:videoId` | ✅ | Remove song from playlist |
| PATCH | `/:id/rename` | ✅ | Rename playlist |
| DELETE | `/:id` | ✅ | Delete playlist |

### Create Playlist — `POST /api/playlists`
**Body**: `{ name }`  
**Response**: `{ success: true, data: { id, name, songs: [], createdAt } }`

### Bulk Add — `POST /api/playlists/:id/songs/bulk`
**Body**: `{ videoIds: ["id1", "id2", ...] }`  
**Response**: `{ success: true, data: { added: 3, skipped: 1 } }`

---

## Audio Streaming
Audio files are served as **static files** at:
```
GET /audio/<firstLetter>/<videoId>.m4a
```
- Supports HTTP **range requests** for seeking.
- Cached with `Cache-Control: max-age=86400` (1 day).
- No authentication required for audio file access.
