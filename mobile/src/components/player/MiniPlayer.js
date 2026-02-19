import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, Animated } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '../../audio/useAudio';
import PlayerScreen from '../../screens/PlayerScreen';
import LoadingSpinner from '../ui/LoadingSpinner';

const MiniPlayer = () => {
  const { currentTrack, isPlaying, isLoading, togglePlay, setMiniPlayerHeight, tabBarHeight } = useAudio();
  const [modalVisible, setModalVisible] = useState(false);

  // ── Slide-up entrance animation ──
  const slideAnim = useRef(new Animated.Value(80)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentTrack) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(80);
      fadeAnim.setValue(0);
    }
  }, [currentTrack, slideAnim, fadeAnim]);

  // ── Progress bar (thin line at the top of mini player) ──
  const { position, duration } = useAudio();
  const progress = duration > 0 ? position / duration : 0;

  const handleLayout = useCallback((e) => {
    const height = e.nativeEvent.layout.height;
    setMiniPlayerHeight(height);
  }, [setMiniPlayerHeight]);

  // Reset height when MiniPlayer hides (no track playing)
  useEffect(() => {
    if (!currentTrack) {
      setMiniPlayerHeight(0);
    }
  }, [currentTrack, setMiniPlayerHeight]);

  if (!currentTrack) return null;

  return (
    <>
      <Animated.View
        style={[
          styles.container,
          { bottom: tabBarHeight },
          {
            transform: [{ translateY: slideAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        {/* Thin progress bar at the top */}
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
        </View>

        <Pressable
          onPress={() => setModalVisible(true)}
          onLayout={handleLayout}
          style={styles.inner}
        >
          <Image source={currentTrack.thumbnail} style={styles.thumbnail} contentFit="cover" />

          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
            <Text style={styles.artist} numberOfLines={1}>{currentTrack.channelTitle}</Text>
          </View>

          <TouchableOpacity
            onPress={(e) => { e.stopPropagation(); togglePlay(); }}
            style={styles.playButton}
          >
            {isLoading ? (
              <LoadingSpinner size={22} color="#1DB954" />
            ) : (
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={24} color="#fff" />
            )}
          </TouchableOpacity>
        </Pressable>
      </Animated.View>

      <Modal
        animationType="slide"
        transparent={false}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <PlayerScreen onClose={() => setModalVisible(false)} />
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 8,
    right: 8,
    backgroundColor: '#282828',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 20,
    zIndex: 1000,
  },
  progressBarBg: {
    height: 2,
    backgroundColor: '#444',
    width: '100%',
  },
  progressBarFill: {
    height: 2,
    backgroundColor: '#1DB954',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: 4,
    backgroundColor: '#333',
  },
  info: {
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 12,
  },
  playButton: {
    padding: 10,
  },
});

export default MiniPlayer;
