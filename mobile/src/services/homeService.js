import api from '../lib/api';
import { sanitizeSong } from '../config';

/**
 * Fetch the personalised home feed.
 * Returns { success, data: { greeting, quickAccess, jumpBackIn, recommendedArtists, newReleases } }
 */
export const getHomeFeed = async (signal) => {
    try {
        const response = await api.get('/home', { signal });
        const json = response.data;

        if (json.success && json.data) {
            const d = json.data;
            // Sanitize song URLs in each section
            if (Array.isArray(d.jumpBackIn)) {
                d.jumpBackIn = d.jumpBackIn.map(sanitizeSong);
            }
            if (Array.isArray(d.newReleases)) {
                d.newReleases = d.newReleases.map(sanitizeSong);
            }
            if (Array.isArray(d.recommendedArtists)) {
                d.recommendedArtists = d.recommendedArtists.map((a) => ({
                    ...a,
                    thumbnail: a.thumbnail ? sanitizeSong({ thumbnail: a.thumbnail }).thumbnail : null,
                }));
            }
            if (Array.isArray(d.quickAccess)) {
                d.quickAccess = d.quickAccess.map((q) => ({
                    ...q,
                    thumbnail: q.thumbnail ? sanitizeSong({ thumbnail: q.thumbnail }).thumbnail : null,
                }));
            }
        }

        return json;
    } catch (error) {
        if (error.name === 'AbortError' || error.name === 'CanceledError') {
            return { success: false, message: 'cancelled', _cancelled: true };
        }
        console.error('Get Home Feed Error:', error);
        return { success: false, message: error.message || 'Could not fetch home feed' };
    }
};

export const getGlobalSongs = async (page = 1, limit = 50, signal) => {
    try {
        const response = await api.get('/songs/global', {
            params: { page, limit },
            signal,
        });
        const data = response.data;

        if (data.success && Array.isArray(data.data)) {
            data.data = data.data.map(sanitizeSong);
        }

        return data;
    } catch (error) {
        // Don't treat intentional aborts (unmount / navigation) as real errors
        if (error.name === 'AbortError' || error.name === 'CanceledError') {
            return { success: false, message: 'cancelled', _cancelled: true };
        }
        console.error('Get Global Songs Error:', error);
        return { success: false, message: error.message || 'Could not fetch songs' };
    }
};
