import api from '../lib/api';
import { sanitizeSong } from '../config';

export const getLibrary = async (page = 1, limit = 20) => {
    try {
        const response = await api.get('/library', { params: { page, limit } });
        const data = response.data;
        
        // Backend returns { success, data: { songs: [...], pagination: {...} } }
        if (data.success && data.data?.songs) {
            data.data.songs = data.data.songs.map(sanitizeSong);
        }
        return data;
    } catch (error) {
        console.error("Get Library Error:", error);
        return { success: false, message: "Could not fetch library" };
    }
};

export const searchLibrary = async (query) => {
    try {
        const response = await api.get('/library/search', { params: { q: query } });
        const data = response.data;
        if (Array.isArray(data)) {
            return data.map(sanitizeSong);
        }
        return data; // Request failed or different format
    } catch (error) {
        console.error("Search Library Error:", error);
        return { success: false, message: "Search failed" };
    }
};

export const addToLibrary = async (videoId) => {
    try {
        const response = await api.post('/library', { videoId });
        return response.data;
    } catch (error) {
        console.error("Add to Library Error:", error);
        return { success: false, message: "Could not add song" };
    }
};

export const removeFromLibrary = async (videoId) => {
    try {
        const response = await api.delete(`/library/${videoId}`);
        return response.data;
    } catch (error) {
        console.error("Remove from Library Error:", error);
        return { success: false, message: "Could not remove song" };
    }
};

/**
 * GET /api/library/overview
 * Fetches unified library data: recentSong, recentlyPlayed, playlists, artistsGrouped, allSongs
 */
export const getLibraryOverview = async () => {
    try {
        const response = await api.get('/library/overview');
        const data = response.data;

        if (data.success && data.data) {
            const d = data.data;
            if (d.recentSong) d.recentSong = sanitizeSong(d.recentSong);
            if (d.recentlyPlayed) d.recentlyPlayed = d.recentlyPlayed.map(sanitizeSong);
            if (d.allSongs) d.allSongs = d.allSongs.map(sanitizeSong);
            if (d.artistsGrouped) {
                d.artistsGrouped = d.artistsGrouped.map(section => ({
                    ...section,
                    data: section.data.map(sanitizeSong),
                }));
            }
        }
        return data;
    } catch (error) {
        console.error("Library Overview Error:", error);
        return { success: false, message: "Could not fetch library overview" };
    }
};

/**
 * POST /api/library/recently-played
 * Record that a song was played.
 */
export const recordRecentlyPlayed = async (videoId) => {
    try {
        const response = await api.post('/library/recently-played', { videoId });
        return response.data;
    } catch (_error) {
        // Silent fail — don't break playback for analytics
        return { success: false };
    }
};
