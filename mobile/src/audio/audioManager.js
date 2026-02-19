import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

class AudioManager {
  constructor() {
    this.player = null;
    this.isSeeking = false;
    this._loadId = 0; // Monotonically increasing ID to discard stale loads
    this._audioConfigured = false;
    this._activeListenerCallback = null;
  }

  async configureAudio() {
    if (this._audioConfigured) return;
    try {
      // STEP 1: Audio mode must be set BEFORE any playback
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        allowsRecording: false,
        shouldRouteThroughEarpiece: false,
        interruptionMode: 'doNotMix',
      });
      this._audioConfigured = true;
      console.log('[AudioManager] Audio mode configured (interruptionMode: doNotMix)');
    } catch (error) {
      console.error('[AudioManager] Error configuring audio:', error);
    }
  }

  /**
   * Forcefully destroy the current player (sync).
   * Removes listener BEFORE pausing to prevent stale status updates.
   * Safe to call even if this.player is null.
   */
  _destroyPlayer() {
    if (this.player) {
      // Remove listener FIRST to prevent stale playing:false updates
      if (this._activeListenerCallback) {
        try {
          this.player.removeAllListeners('playbackStatusUpdate');
        } catch (_) { /* ignore */ }
        this._activeListenerCallback = null;
      }
      try {
        this.player.pause();
      } catch (_) { /* ignore */ }
      try {
        this.player.remove();
      } catch (_) { /* ignore */ }
      this.player = null;
      console.log('[AudioManager] Previous player destroyed');
    }
  }

  async loadAudio(source, shouldPlay = true, onPlaybackStatusUpdate = null, metadata = null) {
    // Increment load ID — any in-flight load with a smaller ID is stale
    const myLoadId = ++this._loadId;

    // STEP 1: Ensure audio mode is configured before anything else
    await this.configureAudio();

    // 2. Destroy whatever is currently playing
    this._destroyPlayer();

    try {
      // STEP 2: Create new player
      const player = createAudioPlayer(source, {
        updateInterval: 500,
      });

      // 3. Check if another loadAudio was called while we were creating the player
      if (myLoadId !== this._loadId) {
        // A newer load superseded us — discard this player
        try { player.remove(); } catch (_) { /* ignore */ }
        return { isLoaded: false, isPlaying: false };
      }

      this.player = player;

      // 4. Attach listener (track it for clean removal in _destroyPlayer)
      if (onPlaybackStatusUpdate) {
        this._activeListenerCallback = onPlaybackStatusUpdate;
        this.player.addListener('playbackStatusUpdate', onPlaybackStatusUpdate);
      }

      // STEP 3: Play FIRST — playback must be active before MediaSession activation
      if (shouldPlay) {
        this.player.play();
        console.log('[AudioManager] Playback started');
      }

      // STEP 4: Activate lock screen / notification controls AFTER playback
      if (metadata && typeof this.player.setActiveForLockScreen === 'function') {
        try {
          this.player.setActiveForLockScreen(
            true,
            {
              title: metadata.title || 'Unknown Title',
              artist: metadata.artist || 'Unknown Artist',
              artworkUrl: metadata.artworkUrl || undefined,
            },
            {
              showSeekForward: true,
              showSeekBackward: true,
            }
          );
          console.log('[AudioManager] Lock screen activated:', metadata.title);
        } catch (e) {
          console.warn('[AudioManager] Lock screen not supported:', e.message);
        }
      }

      return { isLoaded: true, isPlaying: shouldPlay };
    } catch (error) {
      console.error('[AudioManager] Error loading audio:', error);
      // Don't rethrow — the player may still be functional even if
      // lock screen or metadata calls failed
      return { isLoaded: false, isPlaying: false };
    }
  }

  /**
   * Update lock screen / notification metadata for the currently active player.
   * Call this when track info changes (e.g. next track in queue).
   */
  updateLockScreenInfo(metadata) {
    if (this.player && metadata && typeof this.player.updateLockScreenMetadata === 'function') {
      try {
        this.player.updateLockScreenMetadata({
          title: metadata.title || 'Unknown Title',
          artist: metadata.artist || 'Unknown Artist',
          artworkUrl: metadata.artworkUrl || undefined,
        });
        console.log('[AudioManager] Lock screen metadata updated:', metadata.title);
      } catch (e) {
        console.warn('[AudioManager] Lock screen metadata update not supported:', e.message);
      }
    }
  }

  play() {
    if (this.player) {
      this.player.play();
    }
  }

  pause() {
    if (this.player) {
      this.player.pause();
    }
  }

  stop() {
    if (this.player) {
      this.player.pause();
      this.player.seekTo(0);
    }
  }

  seek(positionMillis) {
    if (this.player) {
      this.player.seekTo(positionMillis / 1000);
    }
  }

  setRate(rate) {
    if (this.player) {
      this.player.setPlaybackRate(rate);
    }
  }

  unload() {
    // Clear lock screen controls before destroying player
    if (this.player && typeof this.player.clearLockScreenControls === 'function') {
      try {
        this.player.clearLockScreenControls();
      } catch (_) { /* ignore */ }
    }
    this._destroyPlayer();
  }
}

export default new AudioManager();

