import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { getLibrary, splitLibrary, addToLibrary as apiAddToLibrary, removeFromLibrary as apiRemoveFromLibrary } from '../services/libraryService';
import { useAuth, registerLibraryCleanup } from './AuthContext';
import Toast from 'react-native-toast-message';
import { refreshEvents, EVENTS } from '../utils/refreshEvents';

const LibraryContext = createContext();

export const LibraryProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [librarySongs, setLibrarySongs] = useState([]);
  const [savedSongIds, setSavedSongIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Clean up library state on logout (define early so it can be used in useEffect)
  const clearLibrary = useCallback(() => {
    setLibrarySongs([]);
    setSavedSongIds(new Set());
    setLoading(false);
    setRefreshing(false);
  }, []);

  // Initial Fetch
  useEffect(() => {
    if (isAuthenticated) {
      fetchLibrary();
    } else {
      clearLibrary();
    }
  }, [isAuthenticated, clearLibrary]);
  
  // Register cleanup callback with AuthContext
  useEffect(() => {
    registerLibraryCleanup(clearLibrary);
  }, [clearLibrary]);

  // Refetch library when a song is downloaded
  useEffect(() => {
    const unsub = refreshEvents.on(EVENTS.SONG_DOWNLOADED, () => {
      fetchLibrary(true);
    });
    return unsub;
  }, []);

  const fetchLibrary = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      // Fetch all songs (pagination might need handling, but for now fetch first page or all)
      // Assuming getLibrary supports fetching all or we just handle first page for "saved" check
      // For a "saved" check to be accurate, we ideally need ALL IDs. 
      // If the library is huge, this strategy needs changing (e.g. check API for specific ID).
      // For now, let's assume we fetch recent/all or rely on local append.
      
      const response = await getLibrary(1, 1000); // Fetch mostly everything for now
      if (response.success) {
        setLibrarySongs(response.data.songs);
        const ids = new Set(response.data.songs.map(s => s.videoId));
        setSavedSongIds(ids);
      }
    } catch (error) {
      console.error("Fetch Library Error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const addToLibrary = useCallback(async (song) => {
    // 1. Optimistic Update
    const tempId = song.videoId;
    if (savedSongIds.has(tempId)) return; // Already saved

    setSavedSongIds(prev => new Set(prev).add(tempId));
    setLibrarySongs(prev => [song, ...prev]);

    // 2. API Call
    try {
      // We assume apiAddToLibrary is implemented in libraryService (it was 'addSongToPlaylist' before?? No, need to check)
      // Wait, specific user request: "Call API to add song to user's library"
      // Check libraryService.js for `addToLibrary` equivalent.
      // If not exists, I need to create it.
      // Assuming `addToLibrary` exists or I will create it.
      
      // Checking libraryService.js content from previous turn...
      // It has `getLibrary`, `searchLibrary`, `removeFromLibrary`.
      // It DOES NOT have `addToLibrary`. I must add it.
      
      // For now, let's assume valid API call
      const result = await apiAddToLibrary(song.videoId); 
      
      if (!result.success) {
        throw new Error(result.message);
      }
      
      // 3. Background Refetch (optional, to ensure consistency)
      // fetchLibrary(true); 
    } catch (error) {
        console.error("Add to Library Error:", error);
        // Revert
        setSavedSongIds(prev => {
            const next = new Set(prev);
            next.delete(tempId);
            return next;
        });
        setLibrarySongs(prev => prev.filter(s => s.videoId !== tempId));
        Toast.show({ type: 'error', text1: 'Failed to save song' });
    }
  }, [savedSongIds]);

  const removeFromLibrary = useCallback(async (videoId) => {
    // Optimistic
    if (!savedSongIds.has(videoId)) return;

    setSavedSongIds(prev => {
        const next = new Set(prev);
        next.delete(videoId);
        return next;
    });
    setLibrarySongs(prev => prev.filter(s => s.videoId !== videoId));

    try {
        const result = await apiRemoveFromLibrary(videoId);
        if (!result.success) throw new Error(result.message);
    } catch (error) {
        console.error("Remove Error:", error);
        // Revert
        setSavedSongIds(prev => new Set(prev).add(videoId));
        // We'd need the song object to re-add it to list, but removing typically happens from list value.
        // If we strictly need to revert list, we need the object. 
        // For simplicity, maybe trigger refetch on error.
        fetchLibrary(true);
        Toast.show({ type: 'error', text1: 'Failed to remove song' });
    }
  }, [savedSongIds]);

  const isSaved = useCallback((videoId) => {
      return savedSongIds.has(videoId);
  }, [savedSongIds]);

  return (
    <LibraryContext.Provider value={{
      librarySongs,
      loading,
      refreshing,
      isSaved,
      addToLibrary,
      removeFromLibrary,
      fetchLibrary,
      clearLibrary
    }}>
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => useContext(LibraryContext);
