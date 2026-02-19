import api from '../lib/api';
import { sanitizeSong } from '../config';

export const searchVideos = async (query) => {
    try {
        const response = await api.get('/search', { params: { q: query } });
        return response.data;
    } catch (error) {
        console.error("Search Error:", error);
        return { success: false, message: error.message || "Could not search" };
    }
};

/**
 * Search only locally downloaded songs in the database.
 */
export const searchLocalSongs = async (query) => {
    try {
        const response = await api.get('/search/local', { params: { q: query } });
        const data = response.data;
        if (data.success && data.data) {
            data.data = data.data.map(sanitizeSong);
        }
        return data;
    } catch (error) {
        console.error("Local Search Error:", error);
        return { success: false, message: "Could not search local songs" };
    }
};

/**
 * Get suggested/recently downloaded songs for the default search state.
 */
export const getSuggestions = async () => {
    try {
        const response = await api.get('/search/suggestions');
        const data = response.data;
        if (data.success && data.data) {
            data.data = data.data.map(sanitizeSong);
        }
        return data;
    } catch (error) {
        console.error("Suggestions Error:", error);
        return { success: false, message: "Could not fetch suggestions" };
    }
};

export const requestDownload = async (songData) => {
    try {
        const response = await api.post('/songs/request', songData);
        return response.data;
    } catch (error) {
        console.error("Download Request Error:", error);
        return { success: false, message: "Could not request download" };
    }
};

export const getDownloadStatus = async (videoId) => {
    try {
        const response = await api.get(`/songs/status/${videoId}`);
        return response.data;
    } catch (error) {
        console.error("Status Check Error:", error);
        return { success: false, message: "Could not check status" };
    }
};
