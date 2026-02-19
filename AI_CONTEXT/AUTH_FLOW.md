# Authentication Flow

## Overview
The application uses **JWT (JSON Web Tokens)** with **email OTP verification** for registration.

## Process

### 1. Registration (with Email Verification)
1. User submits `name`, `email`, `password`, `confirmPassword`.
2. Backend validates input (middleware: `validate.register`).
3. **Rate limit**: 5 registration attempts per 15 minutes per IP.
4. Backend checks if email already exists in `User` collection.
5. If a pending `TempUser` exists for that email, it's deleted (allows re-registration).
6. Backend generates a **cryptographically secure 6-digit OTP** (`crypto.randomInt`).
7. Backend creates a `TempUser` document with hashed password (bcrypt pre-save hook) and OTP (10-min expiry).
8. Backend sends OTP via **Brevo (Sendinblue) API** — styled HTML email.
9. Response: `{ success: true, message: "Verification code sent to your email" }`.
10. Mobile app navigates to `VerifyOtpScreen`.

### 2. OTP Verification
1. User enters 6-digit OTP on `VerifyOtpScreen`.
2. Backend validates OTP format (middleware: `validate.verifyOtp`).
3. **Rate limit**: 10 verification attempts per 15 minutes per IP.
4. Backend finds `TempUser` by email, compares OTP, checks expiry.
5. **MongoDB Transaction** begins:
   - Creates verified `User` document (password already hashed from TempUser).
   - Deletes `TempUser` document.
   - Commits transaction.
6. Backend generates **JWT** (30-day expiry, payload: `{ userId }`).
7. Response includes `{ token, user: { id, name, email } }`.

### 3. Resend OTP
1. User taps "Resend" on `VerifyOtpScreen`.
2. Backend generates a new OTP, updates `TempUser`, sends via Brevo.
3. **Rate limit**: 10 attempts per 15 minutes per IP.

### 4. Login
1. User submits `email` and `password`.
2. Backend finds `User` by email (verified users only).
3. Backend compares password hash using `bcrypt.compare`.
4. Backend generates **JWT** (30-day expiry).
5. Response includes `{ token, user: { id, name, email } }`.

### 5. Token Storage (Mobile)
1. App receives the JWT token from login or OTP verification.
2. Token stored in **AsyncStorage** with key `userToken`.
3. Auth context updates: `isAuthenticated = true`.

### 6. Authenticated Requests
1. For every API call to a protected route:
2. `getAuthHeader()` retrieves token from AsyncStorage.
3. Adds header: `Authorization: Bearer <token>`.
4. Backend `auth` middleware:
   - Extracts token from `Authorization` header.
   - Verifies with `jwt.verify(token, secret)`.
   - Attaches `req.userId` from decoded payload.
   - Returns `401` if token is missing, invalid, or expired.

### 7. Logout
1. User taps Logout on `ProfileScreen`.
2. **Audio cleanup**: Stops playback, unloads player, clears queue (via registered callback).
3. **Library cleanup**: Clears `librarySongs` and `savedSongIds` (via registered callback).
4. **Token removal**: `AsyncStorage.removeItem('userToken')`.
5. Auth context updates: `isAuthenticated = false`.
6. Toast notification: "Logged Out — See you later!".
7. App navigates to Auth Stack (automatic via conditional rendering).

## Security Notes
- Passwords are hashed with **bcrypt** (10 salt rounds).
- OTPs are generated using **crypto.randomInt** (CSPRNG).
- JWT tokens expire after **30 days**.
- TempUser documents auto-delete after **15 minutes** (MongoDB TTL).
- OTP codes expire after **10 minutes**.
- Rate limiting prevents brute-force attacks on registration and OTP endpoints.
