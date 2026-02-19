import React, { memo, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Easing } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '../../audio/AudioProvider';
import { useLibrary } from '../../context/LibraryContext';
import { requestDownload, getDownloadStatus } from '../../services/searchService';
import { sanitizeUrl } from '../../config';
import Toast from 'react-native-toast-message';
import { refreshEvents, EVENTS } from '../../utils/refreshEvents';

const COLORS = {
  accent: '#1DB954',
  textPrimary: '#fff',
  textSecondary: '#b3b3b3',
  border: '#222',
  card: '#1a1a1a',
};

const SearchItem = ({ item }) => {
  const { playSong, currentTrack, isPlaying } = useAudio();
  const { isSaved, addToLibrary } = useLibrary();
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');
  const spinAnim = useRef(new Animated.Value(0)).current;
  const abortRef = useRef(false); // abort flag for download polling

  const saved = isSaved(item.videoId);
  const isCurrent = currentTrack?.videoId === item.videoId;

  // ── Abort download polling on unmount ──
  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  // ── Spin animation for download ──
  useEffect(() => {
    if (downloading) {
      const loop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      loop.start();
      return () => loop.stop();
    } else {
      spinAnim.setValue(0);
    }
  }, [downloading, spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handlePlay = async () => {
    if (downloading) return;

    // If already downloaded or in library, play directly
    if (item.alreadyDownloaded || saved) {
      playSong(item);
      return;
    }

    // Request download, then play when ready
    try {
      setDownloading(true);
      setDownloadProgress('Requesting...');

      const result = await requestDownload({
        videoId: item.videoId,
        title: item.title,
        thumbnail: item.thumbnail,
        duration: item.duration,
        channelTitle: item.channelTitle,
      });

      if (!result.success) {
        Toast.show({
          type: 'error',
          text1: 'Download Failed',
          text2: result.message || 'Could not download this song',
          visibilityTime: 3000,
        });
        setDownloading(false);
        setDownloadProgress('');
        return;
      }

      if (result.data?.status === 'ready') {
        // Already on server — build streamUrl and play
        setDownloading(false);
        setDownloadProgress('');
        const songWithStream = buildPlayableSong(item);
        addToLibrary(songWithStream);
        // Small delay so library state propagates before play
        setTimeout(() => playSong(songWithStream), 300);
        refreshEvents.emit(EVENTS.SONG_DOWNLOADED, songWithStream);
        Toast.show({
          type: 'success',
          text1: 'Ready',
          text2: `Playing "${item.title}"`,
          visibilityTime: 2000,
        });
        return;
      }

      // Poll for download completion
      setDownloadProgress('Downloading...');
      Toast.show({
        type: 'info',
        text1: 'Downloading',
        text2: item.title,
        visibilityTime: 2000,
      });

      abortRef.current = false;
      const maxAttempts = 60;
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        // Stop polling if component unmounted or user navigated away
        if (abortRef.current) {
          setDownloading(false);
          setDownloadProgress('');
          return;
        }
        setDownloadProgress(`Downloading${'.'.repeat((i % 3) + 1)}`);

        const status = await getDownloadStatus(item.videoId);

        if (status.success && status.data?.status === 'ready') {
          setDownloading(false);
          setDownloadProgress('');
          const songWithStream = buildPlayableSong(item);
          addToLibrary(songWithStream);
          // Small delay so library state propagates before play
          setTimeout(() => playSong(songWithStream), 300);
          refreshEvents.emit(EVENTS.SONG_DOWNLOADED, songWithStream);
          Toast.show({
            type: 'success',
            text1: 'Download Complete',
            text2: `Now playing "${item.title}"`,
            visibilityTime: 2500,
          });
          return;
        }

        if (status.data?.status === 'failed') {
          Toast.show({
            type: 'error',
            text1: 'Download Failed',
            text2: 'The song could not be processed',
            visibilityTime: 3000,
          });
          setDownloading(false);
          setDownloadProgress('');
          return;
        }
      }

      Toast.show({
        type: 'error',
        text1: 'Timed Out',
        text2: 'Download took too long. Try again later.',
        visibilityTime: 3000,
      });
      setDownloading(false);
      setDownloadProgress('');
    } catch (error) {
      console.error('Download and play error:', error);
      Toast.show({
        type: 'error',
        text1: 'Something Went Wrong',
        text2: error.message || 'Please try again',
        visibilityTime: 3000,
      });
      setDownloading(false);
      setDownloadProgress('');
    }
  };

  /**
   * Build a song object with streamUrl so loadTrack can resolve the audio.
   * loadTrack already has a fallback that constructs the path from videoId,
   * but we set streamUrl explicitly for reliability.
   */
  const buildPlayableSong = (song) => ({
    videoId: song.videoId,
    title: song.title,
    thumbnail: sanitizeUrl(song.thumbnail),
    duration: song.duration,
    channelTitle: song.channelTitle,
    // streamUrl left null — loadTrack will construct from videoId path
    streamUrl: null,
  });

  return (
    <Pressable
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={handlePlay}
    >
      {/* Thumbnail */}
      <View style={styles.thumbWrap}>
        <Image source={item.thumbnail} style={styles.thumbnail} contentFit="cover" />
        {saved && (
          <View style={styles.savedBadge}>
            <Ionicons name="checkmark" size={10} color="#000" />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={[styles.title, isCurrent && styles.activeTitle]} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.channel} numberOfLines={1}>
            {item.channelTitle}
          </Text>
          {item.alreadyDownloaded && !saved && (
            <>
              <Text style={styles.dot}>•</Text>
              <Ionicons name="cloud-done-outline" size={12} color={COLORS.textSecondary} />
            </>
          )}
        </View>
        {downloading && downloadProgress ? (
          <Text style={styles.progressText}>{downloadProgress}</Text>
        ) : null}
      </View>

      {/* Action button */}
      <View style={styles.action}>
        {downloading ? (
          <Animated.View style={[styles.spinnerWrap, { transform: [{ rotate: spin }] }]}>
            <Ionicons name="sync" size={24} color={COLORS.accent} />
          </Animated.View>
        ) : (
          <Pressable style={styles.playButton} onPress={handlePlay} hitSlop={8}>
            <Ionicons
              name={isCurrent && isPlaying ? 'pause-circle' : 'play-circle'}
              size={34}
              color={isCurrent ? COLORS.accent : COLORS.textPrimary}
            />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  pressed: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  thumbWrap: {
    position: 'relative',
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: '#333',
  },
  savedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 14,
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginRight: 10,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 3,
  },
  activeTitle: {
    color: COLORS.accent,
    fontWeight: 'bold',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  channel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    maxWidth: '85%',
    marginRight: 5,
  },
  dot: {
    color: COLORS.textSecondary,
    marginHorizontal: 4,
    fontSize: 13,
  },
  progressText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  action: {
    marginLeft: 8,
  },
  playButton: {
    padding: 4,
  },
  spinnerWrap: {
    padding: 4,
  },
});

export default memo(SearchItem);
