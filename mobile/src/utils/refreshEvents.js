/**
 * Simple event emitter for cross-screen refresh signals.
 *
 * Usage:
 *   import { refreshEvents, EVENTS } from '../utils/refreshEvents';
 *
 *   // Emit (e.g. after a download completes)
 *   refreshEvents.emit(EVENTS.SONG_DOWNLOADED);
 *
 *   // Listen
 *   useEffect(() => {
 *     const unsub = refreshEvents.on(EVENTS.SONG_DOWNLOADED, () => refetch());
 *     return unsub;
 *   }, []);
 */

const listeners = {};

export const EVENTS = {
  SONG_DOWNLOADED: 'song_downloaded',
};

export const refreshEvents = {
  on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);
    // Return unsubscribe function
    return () => {
      listeners[event] = listeners[event].filter((cb) => cb !== callback);
    };
  },

  emit(event, data) {
    if (!listeners[event]) return;
    listeners[event].forEach((cb) => {
      try {
        cb(data);
      } catch (e) {
        console.warn('[refreshEvents] listener error:', e);
      }
    });
  },
};
