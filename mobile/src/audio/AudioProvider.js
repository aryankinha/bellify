import React, { createContext, useState, useEffect, useCallback, useRef, useContext } from 'react';
import audioManager from './audioManager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLibrary } from '../context/LibraryContext';
import { BASE_URL, sanitizeUrl } from '../config';
import { registerAudioCleanup } from '../context/AuthContext';
import { recordRecentlyPlayed } from '../services/libraryService';

export const AudioContext = createContext();

export const useAudio = () => useContext(AudioContext);

export const AudioProvider = ({ children }) => {
  const { addToLibrary, isSaved, librarySongs } = useLibrary();
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueueState] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Queue metadata: 'library' | 'playlist' | 'artist'
  const [queueType, setQueueType] = useState('library');
  const [queueSourceId, setQueueSourceId] = useState(null);

  // Layout measurements for MiniPlayer / Tab Bar offset
  const [miniPlayerHeight, setMiniPlayerHeight] = useState(0);
  const [tabBarHeight, setTabBarHeight] = useState(0);

  // ── Minimal ref for async callbacks (didJustFinish) ──
  // Only queue + currentIndex are needed by playNext when called from
  // the native status callback, which may fire long after the render
  // that set up the listener.
  const stateRef = useRef({ queue: [], currentIndex: -1 });
  const positionRef = useRef(0);

  // ── Initialize queue from library on mount / when library loads ──
  const _queueInitialized = useRef(false);
  useEffect(() => {
    if (librarySongs.length > 0 && queueType === 'library' && !_queueInitialized.current) {
      setQueueState(librarySongs);
      if (currentIndex === -1) {
        setCurrentIndex(0);
        stateRef.current.currentIndex = 0;
      }
      stateRef.current.queue = librarySongs;
      _queueInitialized.current = true;
    }
  }, [librarySongs, queueType]);

  useEffect(() => {
    audioManager.configureAudio();
    registerAudioCleanup(cleanup);
    return () => {
        audioManager.unload();
    };
  }, [cleanup]);

  // ── Auth token helper ──
  const getAuthToken = async () => {
       return await AsyncStorage.getItem('userToken');
  };

  // ── Track loader ──
  const loadTrack = async (track, autoPlay = true) => {
    try {
      setIsLoading(true);

      const token = await getAuthToken();
      
      let uri = track.streamUrl;
      
      if (uri) {
          uri = sanitizeUrl(uri);
      }

      const headers = {};
      if (token) {
          headers['Authorization'] = `Bearer ${token}`;
      }

      if (!uri) {
           const firstLetter = track.videoId[0].toLowerCase();
           uri = `${BASE_URL}/audio/${firstLetter}/${track.videoId}.m4a`;
      }

      uri = sanitizeUrl(uri);
      
      console.log(`[AudioProvider] Loading track: ${track.title}`);
      console.log(`[AudioProvider] Audio URI: ${uri}`);
      
      const source = { uri, headers };

      const metadata = {
        title: track.title || 'Unknown Title',
        artist: track.artist || track.channelTitle || 'Bellify',
        artworkUrl: track.thumbnail ? sanitizeUrl(track.thumbnail) : undefined,
      };
      const result = await audioManager.loadAudio(source, autoPlay, stableOnPlaybackStatusUpdate, metadata);

      if (!result.isLoaded) {
        console.warn(`[AudioProvider] Failed to load audio for: ${track.title} (URI: ${uri})`);
        setIsLoading(false);
        return;
      }
      
      setCurrentTrack(track);
      setIsPlaying(autoPlay);
      setIsLoading(false);

      if (track.videoId) {
        recordRecentlyPlayed(track.videoId).catch(() => {});
      }
    } catch (error) {
      console.error('[AudioProvider] loadTrack error:', error?.message || error);
      setIsLoading(false);
    }
  };

  // ── Track-end handler (called from native callback) ──
  const playNextRef = useRef(null);

  const handleTrackEnd = useCallback(() => {
    // Delegate to the latest playNext via ref
    playNextRef.current?.();
  }, []);

  // Stable callback for native listener — never changes identity
  const stableOnPlaybackStatusUpdate = useCallback((status) => {
    if (status.isLoaded) {
      const pos = status.currentTime * 1000;
      setPosition(pos);
      positionRef.current = pos;
      setDuration((status.duration || 0) * 1000);
      setIsPlaying(status.playing);
      setIsLoading(status.isBuffering);

      if (status.didJustFinish && !status.loop) {
        handleTrackEnd();
      }
    }
  }, [handleTrackEnd]);

  /**
   * ═══════════════════════════════════════════════════════════════════════
   * UNIFIED QUEUE SYSTEM
   * ═══════════════════════════════════════════════════════════════════════
   * Supports 3 queue types: library | playlist | artist
   */

  /**
   * Set the playback queue with type and source identification
   * @param {Array} songsArray - Array of song objects
   * @param {number} startIndex - Index to start playback
   * @param {string} type - 'library' | 'playlist' | 'artist'
   * @param {string|null} sourceId - playlistId or artistName (null for library)
   */
  const setQueue = async (songsArray, startIndex, type = 'library', sourceId = null) => {
    if (!songsArray || songsArray.length === 0) {
      console.warn('[AudioProvider] setQueue called with empty array');
      return;
    }

    const trackToPlay = songsArray[startIndex];
    
    // Auto-add to library if not already saved
    if (trackToPlay && !isSaved(trackToPlay.videoId)) {
      addToLibrary(trackToPlay);
    }

    // Update queue state + ref atomically
    setQueueState(songsArray);
    setCurrentIndex(startIndex);
    setQueueType(type);
    setQueueSourceId(sourceId);
    stateRef.current = { queue: songsArray, currentIndex: startIndex };

    await loadTrack(songsArray[startIndex]);
    
    console.log(`[AudioProvider] Queue set: ${type}${sourceId ? ` (${sourceId})` : ''} | ${songsArray.length} songs | Starting at index ${startIndex}`);
  };

  /**
   * Play from Library Queue
   * Queue contains all songs in user's library
   */
  const playFromLibrary = async (song) => {
    const songIndex = librarySongs.findIndex(s => s.videoId === song.videoId);
    if (songIndex === -1) {
      // Song not yet in library array — play directly as a single track
      console.log('[AudioProvider] Song not in library yet, playing directly');
      setQueueState([song]);
      setCurrentIndex(0);
      setQueueType('library');
      setQueueSourceId(null);
      stateRef.current = { queue: [song], currentIndex: 0 };
      await loadTrack(song);
      return;
    }
    await setQueue(librarySongs, songIndex, 'library', null);
  };

  /**
   * Play from Playlist Queue
   * Queue contains only songs in the specific playlist
   */
  const playFromPlaylist = async (playlistSongs, song, playlistId) => {
    const songIndex = playlistSongs.findIndex(s => s.videoId === song.videoId);
    if (songIndex === -1) {
      console.warn('[AudioProvider] Song not found in playlist');
      return;
    }
    await setQueue(playlistSongs, songIndex, 'playlist', playlistId);
  };

  /**
   * Play from Artist Queue
   * Queue contains all songs by the same artist/channel
   */
  const playFromArtist = async (song, allSongs) => {
    const artistName = song.channelTitle || song.artist || 'Unknown Artist';
    
    const artistSongs = allSongs.filter(s => 
      (s.channelTitle === artistName) || (s.artist === artistName)
    );

    if (artistSongs.length === 0) {
      console.warn('[AudioProvider] No songs found for artist:', artistName);
      return;
    }

    const songIndex = artistSongs.findIndex(s => s.videoId === song.videoId);
    
    await setQueue(
      artistSongs, 
      songIndex !== -1 ? songIndex : 0, 
      'artist', 
      artistName
    );
  };

  const playNext = async () => {
    const { queue: q, currentIndex: idx } = stateRef.current;
    
    const nextIndex = idx + 1;
    
    if (nextIndex >= q.length) {
      setIsPlaying(false);
      await audioManager.pause();
      return;
    }
    
    // Update state + ref atomically
    setCurrentIndex(nextIndex);
    stateRef.current.currentIndex = nextIndex;

    await loadTrack(q[nextIndex]);
  };

  // Keep playNextRef always pointing to the latest playNext
  playNextRef.current = playNext;

  const playPrevious = async () => {
    const { queue: q, currentIndex: idx } = stateRef.current;
    
    // If we're more than 3 seconds in, restart current song
    if (positionRef.current > 3000) {
      await audioManager.seek(0);
      await audioManager.play();
      return;
    }

    const prevIndex = idx - 1;
    
    if (prevIndex < 0) {
      await audioManager.seek(0);
      await audioManager.play();
      return;
    }
    
    // Update state + ref atomically
    setCurrentIndex(prevIndex);
    stateRef.current.currentIndex = prevIndex;
    
    await loadTrack(q[prevIndex]);
  };

  const togglePlay = async () => {
    try {
        if (isPlaying) {
            setIsPlaying(false);
            await audioManager.pause();
        } else {
            setIsPlaying(true);
            await audioManager.play();
        }
    } catch (error) {
        setIsPlaying(!isPlaying);
    }
  };

  const seekTo = async (millis) => {
    await audioManager.seek(millis);
  };
  
  const playSong = async (song) => {
    // Read from ref (not React state) to avoid stale closures
    const { queue: q } = stateRef.current;
    
    // If song exists in the current queue, jump to it without re-building queue
    const existingIndex = q.findIndex(t => t.videoId === song.videoId);
    if (existingIndex !== -1) {
      setCurrentIndex(existingIndex);
      stateRef.current.currentIndex = existingIndex;
      await loadTrack(q[existingIndex]);
      return;
    }
    
    // Default: play from library context
    await playFromLibrary(song);
  };
  
  // Clean up audio state on logout
  const cleanup = useCallback(async () => {
    try {
      await audioManager.stop();
      audioManager.unload();
      setCurrentTrack(null);
      setQueueState([]);
      setCurrentIndex(-1);
      setIsPlaying(false);
      setPosition(0);
      setDuration(0);
      setIsLoading(false);
      setQueueType('library');
      setQueueSourceId(null);
      stateRef.current = { queue: [], currentIndex: -1 };
      _queueInitialized.current = false;
    } catch (error) {
      console.error('[AudioProvider] Cleanup error:', error);
    }
  }, []);

  const values = {
    currentTrack,
    queue,
    currentIndex,
    queueType,
    queueSourceId,
    isPlaying,
    isLoading,
    position,
    duration,
    miniPlayerHeight,
    setMiniPlayerHeight,
    tabBarHeight,
    setTabBarHeight,
    // Unified queue system
    setQueue,
    playFromLibrary,
    playFromPlaylist,
    playFromArtist,
    // Playback controls
    playSong,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    cleanup
  };

  return (
    <AudioContext.Provider value={values}>
      {children}
    </AudioContext.Provider>
  );
};
