import api from '../lib/api';
import { sanitizeSong } from '../config';

const BASE = '/playlists';

export const getPlaylists = async () => {
    try {
        const response = await api.get(BASE);
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (getPlaylists):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const createPlaylist = async (name) => {
    try {
        const response = await api.post(BASE, { name });
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (createPlaylist):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const getPlaylistById = async (id) => {
    try {
        const response = await api.get(`${BASE}/${id}`);
        const data = response.data;
        if (data.success && data.data?.songs) {
            data.data.songs = data.data.songs.map(sanitizeSong);
        }
        return data;
    } catch (error) {
        console.error('Playlist API Error (getPlaylistById):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const addSongToPlaylist = async (id, videoId) => {
    try {
        const response = await api.post(`${BASE}/${id}/songs`, { videoId });
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (addSong):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const bulkAddSongsToPlaylist = async (id, videoIds) => {
    try {
        const response = await api.post(`${BASE}/${id}/songs/bulk`, { videoIds });
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (bulkAdd):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const removeSongFromPlaylist = async (id, videoId) => {
    try {
        const response = await api.delete(`${BASE}/${id}/songs/${videoId}`);
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (removeSong):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const renamePlaylist = async (id, name) => {
    try {
        const response = await api.patch(`${BASE}/${id}/rename`, { name });
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (rename):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};

export const deletePlaylist = async (id) => {
    try {
        const response = await api.delete(`${BASE}/${id}`);
        return response.data;
    } catch (error) {
        console.error('Playlist API Error (delete):', error);
        return { success: false, message: error.message || 'Network error' };
    }
};
