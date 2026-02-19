# Database Schema

## Overview
The application uses **MongoDB Atlas** with **Mongoose 8.x** as the ODM (Object Document Mapper).

## Collections

### Users
Stores verified user accounts. Created only after OTP email verification.

```javascript
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true,
           match: /^\S+@\S+\.\S+$/ },
  passwordHash: { type: String, required: true },   // bcrypt hashed
}, { timestamps: true });  // createdAt, updatedAt auto-managed
```

### TempUsers
Temporary storage for pending registrations (pre-OTP verification). Documents auto-delete after 15 minutes via MongoDB TTL index.

```javascript
const tempUserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },   // bcrypt hashed (pre-save hook)
  otp: { type: String, required: true },             // 6-digit code
  otpExpires: { type: Date, required: true },        // 10 minutes from creation
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => Date.now() + 15 * 60 * 1000 }, // TTL field
});

// TTL index — MongoDB auto-deletes after expiresAt
tempUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Pre-save hook hashes passwordHash with bcrypt
```

### Songs
Global song catalog. One entry per unique YouTube video. Shared across all users.

```javascript
const songSchema = new mongoose.Schema({
  videoId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  thumbnail: { type: String, required: true },       // YouTube thumbnail URL
  duration: { type: String, required: true },         // Formatted string (e.g. "4:13")
  channelTitle: { type: String, required: true },
  status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
  filePath: { type: String },                         // e.g. "a/abc123xyz.m4a"
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
songSchema.index({ status: 1 });
```

### UserLibraries
Junction collection linking Users to Songs (personal library).

```javascript
const userLibrarySchema = new mongoose.Schema({
  userId: { type: ObjectId, ref: 'User', required: true },
  videoId: { type: String, required: true },
  addedAt: { type: Date, default: Date.now },
});

// Prevent duplicate entries
userLibrarySchema.index({ userId: 1, videoId: 1 }, { unique: true });
// Faster queries sorted by recent
userLibrarySchema.index({ userId: 1, addedAt: -1 });
```

### Playlists
User-created playlists containing videoId references.

```javascript
const playlistSchema = new mongoose.Schema({
  userId: { type: ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  songs: [{ type: String }],   // Array of videoId strings
  createdAt: { type: Date, default: Date.now },
});
playlistSchema.index({ userId: 1 });
```

## Relationships
- **Users** ← 1:N → **UserLibraries** (each entry links to a Song by videoId)
- **Users** ← 1:N → **Playlists**
- **Playlists** store an array of **videoId strings** (referencing Songs)
- **Songs** are globally shared — multiple users can reference the same Song
- **TempUsers** are transient — promoted to Users after OTP verification, then deleted

## Important Notes
- Song `duration` is stored as a **formatted string** (e.g. `"4:13"`), not seconds.
- `streamUrl` is computed at API response time: `${BASE_URL}/audio/${filePath}`.
- UserLibrary uses **upsert** pattern to prevent duplicate key errors.
- TempUser → User migration uses **MongoDB transactions** for atomicity.
