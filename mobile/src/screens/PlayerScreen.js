import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, Animated } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useAudio } from '../audio/useAudio';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const { width } = Dimensions.get('window');

const PlayerScreen = ({ onClose }) => {
  const {
    currentTrack,
    isPlaying,
    isLoading,
    togglePlay,
    playNext,
    playPrevious,
    position,
    duration,
    seekTo
  } = useAudio();

  const [isSliding, setIsSliding] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);

  // ── Artwork scale animation on track change ──
  const artScale = useRef(new Animated.Value(0.92)).current;
  const artOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentTrack) {
      artScale.setValue(0.92);
      artOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(artScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(artOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [currentTrack?.videoId]);

  // ── Play/pause button pulse on state change ──
  const btnScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.85, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, tension: 120, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [isPlaying]);

  // Sync slider with actual position unless user is dragging
  useEffect(() => {
    if (!isSliding) {
      setSliderValue(position);
    }
  }, [position, isSliding]);

  const formatTime = (millis) => {
    if (!millis) return '0:00';
    const minutes = Math.floor(millis / 60000);
    const seconds = ((millis % 60000) / 1000).toFixed(0);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleSlidingStart = () => {
    setIsSliding(true);
  };

  const handleSlidingComplete = async (value) => {
    await seekTo(value);
    setIsSliding(false);
  };

  if (!currentTrack) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [
            styles.downButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="chevron-down" size={30} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Now Playing</Text>
        <View style={{ width: 30 }} />
      </View>

      <View style={styles.content}>
        {/* ── Animated Artwork ── */}
        <Animated.View
          style={[
            styles.artworkWrapper,
            {
              transform: [{ scale: artScale }],
              opacity: artOpacity,
            },
          ]}
        >
          <Image source={currentTrack.thumbnail} style={styles.artwork} contentFit="cover" />
          {isLoading && (
            <View style={styles.artworkLoadingOverlay}>
              <LoadingSpinner size={48} color="#1DB954" />
              <Text style={styles.loadingText}>Loading…</Text>
            </View>
          )}
        </Animated.View>

        <View style={styles.trackInfo}>
          <Text style={styles.title} numberOfLines={2}>{currentTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentTrack.channelTitle}</Text>
        </View>

        {/* ── Progress Slider ── */}
        <View style={styles.progressContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration || 1}
            value={sliderValue}
            minimumTrackTintColor="#1DB954"
            maximumTrackTintColor="#444"
            thumbTintColor="#fff"
            onSlidingStart={handleSlidingStart}
            onSlidingComplete={handleSlidingComplete}
            onValueChange={setSliderValue}
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(sliderValue)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        {/* ── Controls ── */}
        <View style={styles.controls}>
          <Pressable
            onPress={playPrevious}
            style={({ pressed }) => [
              styles.controlButton,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Ionicons name="play-skip-back" size={42} color="#fff" />
          </Pressable>

          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <Pressable
              onPress={togglePlay}
              style={({ pressed }) => [
                styles.playPauseButton,
                { opacity: pressed ? 0.9 : 1 },
              ]}
            >
              {isLoading ? (
                <LoadingSpinner size={36} color="#000" />
              ) : (
                <Ionicons name={isPlaying ? 'pause' : 'play'} size={50} color="#000" />
              )}
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={playNext}
            style={({ pressed }) => [
              styles.controlButton,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Ionicons name="play-skip-forward" size={42} color="#fff" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  downButton: {
    padding: 10,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'space-evenly',
    paddingBottom: 40,
  },
  artworkWrapper: {
    width: width - 60,
    height: width - 60,
    borderRadius: 12,
    alignSelf: 'center',
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    position: 'relative',
  },
  artwork: {
    width: '100%',
    height: '100%',
  },
  artworkLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '500',
  },
  trackInfo: {
    marginTop: 10,
    paddingHorizontal: 5,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 18,
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    marginTop: 15,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
  },
  timeText: {
    color: '#b3b3b3',
    fontSize: 13,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 40,
  },
  controlButton: {
    padding: 8,
  },
  playPauseButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});

export default PlayerScreen;