# Project Overview

## Project Name
**Bellify** — A music streaming app powered by YouTube

## Description
Bellify is a music streaming application where users search for songs on YouTube, the backend downloads audio via **yt-dlp**, and the mobile app streams the downloaded audio. It features personal libraries, playlists, and queue-based playback with lock screen controls.

## Core Technology Stack

### Backend
- **Runtime**: Node.js (≥18.0.0)
- **Framework**: Express.js 4.x
- **Database**: MongoDB (Mongoose 8.x) — MongoDB Atlas in production
- **Authentication**: JWT (jsonwebtoken) — 30-day token expiry
- **Password Hashing**: bcrypt
- **Email**: Brevo (Sendinblue) API — OTP verification emails
- **YouTube Integration**: YouTube Data API v3 (via axios) + yt-dlp (CLI) for audio download
- **Rate Limiting**: express-rate-limit
- **Architecture**: Monolithic REST API, Single Server

### Mobile
- **Framework**: React Native 0.81.5
- **Platform**: Expo SDK 54 (development builds, new architecture enabled)
- **Navigation**: React Navigation v7 (Bottom Tabs + Native Stack)
- **Audio Playback**: expo-audio (with lock screen controls)
- **State Management**: React Context (AuthContext, LibraryContext, AudioContext)
- **Storage**: AsyncStorage (for JWT token)
- **HTTP Client**: Native `fetch` API (no Axios)
- **UI Toolkit**: Ionicons, expo-image, react-native-toast-message

## Key Features
- **Email-Verified Registration**: OTP-based signup with Brevo email service
- **YouTube Search**: Search YouTube and download audio to server
- **Audio Streaming**: Stream downloaded audio files with queue management
- **Personal Library**: Save/remove songs to personal library
- **Playlists**: Create, rename, delete playlists; add/remove/bulk-add songs
- **Queue Types**: Library queue, Playlist queue, Artist queue
- **Lock Screen Controls**: Play/pause, next/previous, seek from lock screen
- **Android Immersive Mode**: Edge-to-edge with hidden navigation bar

## Project Structure
- **/backend**: Node.js Express server — API, models, controllers, download pipeline
- **/mobile**: Expo React Native app — screens, navigation, audio system, services
- **/AI_CONTEXT**: AI-readable project documentation (this folder)
