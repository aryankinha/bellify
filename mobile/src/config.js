// ─── Central API Configuration ──────────────────────────────────────
// Backend is hosted at bellify-api.aryankinha.tech.
// EXPO_PUBLIC_API_URL env var overrides the default if set.

// Server base URL (no trailing slash)
const SERVER_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://bellify-api.aryankinha.tech';

export const BASE_URL = SERVER_URL;
export const API_URL = `${BASE_URL}/api`;

/**
 * Replace localhost / 127.0.0.1 references in any URL with the real server URL.
 * This handles streamUrl values stored in MongoDB with the old localhost BASE_URL.
 */
export const sanitizeUrl = (url) => {
  if (!url) return url;
  return url
    .replace(/https?:\/\/localhost:\d+/g, SERVER_URL)
    .replace(/https?:\/\/127\.0\.0\.1:\d+/g, SERVER_URL);
};

export const sanitizeSong = (song) => {
  if (!song) return song;
  return {
    ...song,
    thumbnail: sanitizeUrl(song.thumbnail),
    streamUrl: sanitizeUrl(song.streamUrl),
  };
};

